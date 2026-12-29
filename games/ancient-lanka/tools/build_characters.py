#!/usr/bin/env python3
"""Builds the villagers from the CC0 MakeHuman base mesh.
   python3 build_characters.py <makehuman/data> <mpfb rigs dir> <out dir>
Every person = body shape targets + clothes cut from the mesh's own cloth helpers + a painted skin."""
import sys, json, base64, os, subprocess, tempfile
import numpy as np
from PIL import Image, ImageFilter
from functools import lru_cache
MH, RIG, OUT = sys.argv[1:4]
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(7)

# ---------- base mesh ----------
V, T, G = [], [], {}
g = ''
for l in open(MH + '/3dobjs/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'vt': T.append([float(x) for x in p[1:3]])
    elif p[0] == 'g': g = p[1]
    elif p[0] == 'f':
        G.setdefault(g, []).append([[int(i or 1) - 1 for i in x.split('/')[:2]] for x in p[1:]])
V, T = np.array(V), np.array(T)
JOINT = {k: np.unique([c[0] for f in v for c in f]) for k, v in G.items() if k.startswith('joint')}

rig = json.load(open(RIG + '/rig.cmu_mb.json')); rig = rig.get('bones', rig)
wj = json.load(open(RIG + '/weights.cmu_mb.json'))['weights']
order = []
def visit(n):
    order.append(n)
    for k in rig:
        if rig[k]['parent'] == n: visit(k)
visit('Hips')
W = np.zeros((len(V), len(order)))
for k, l in wj.items():
    for i, w in l: W[i, order.index(k)] = w
W[W.sum(1) == 0, order.index('Head')] = 1
W /= W.sum(1, keepdims=True)

@lru_cache(None)
def target(path):
    a = np.zeros((len(V), 3))
    for l in open(f'{MH}/targets/{path}.target'):
        p = l.split()
        if len(p) == 4 and p[0][0] != '#': a[int(p[0])] = [float(x) for x in p[1:]]
    return a

def shape(c):
    v = V.copy(); m = 'macrodetails/'
    gen = c['sex']; age = c['age']                       # age 0 = young adult, 1 = old
    mus = {'averagemuscle': 1 - abs(c['muscle']), 'maxmuscle': max(c['muscle'], 0), 'minmuscle': max(-c['muscle'], 0)}
    wei = {'averageweight': 1 - abs(c['weight']), 'maxweight': max(c['weight'], 0), 'minweight': max(-c['weight'], 0)}
    for a, aw in ((('child', 1.),) if c.get('child') else (('young', 1 - age), ('old', age))):
        if not aw: continue
        for e, ew in (('caucasian', .52), ('african', .3), ('asian', .18)): v += target(f'{m}{e}-{gen}-{a}') * aw * ew
        for mu, muw in mus.items():
            for we, wew in wei.items():
                k = aw * muw * wew
                if k <= 0: continue
                v += target(f'{m}universal-{gen}-{a}-{mu}-{we}') * k
                h = c.get('height', 0)
                if h: v += target(f"{m}height/{gen}-{a}-{mu}-{we}-{'max' if h > 0 else 'min'}height") * k * abs(h)
                if not c.get('child'): v += target(f'{m}proportions/{gen}-{a}-{mu}-{we}-idealproportions') * k * .5
    for t, w in c.get('face', {}).items():
        for s in ('l-', 'r-') if t.split('/')[1].startswith('*') else ('',):
            v += target(t.replace('*', s)) * w
    return v

def normals(v, tris):
    n = np.zeros_like(v); a, b, c = v[tris[:, 0]], v[tris[:, 1]], v[tris[:, 2]]
    fn = np.cross(b - a, c - a)
    for i in range(3): np.add.at(n, tris[:, i], fn)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)

# ---------- small mesh class: position, normal, uv, weights, tris ----------
class M:
    def __init__(s, p, n, uv, w, t): s.p, s.n, s.uv, s.w, s.t = p, n, uv, w, t
def from_group(v, faces, keep=None):
    """split vertices on uv seams"""
    key, idx, out = {}, [], []
    for f in faces:
        if keep is not None and not keep([c[0] for c in f]): continue
        q = []
        for vi, ti in f:
            k = (vi, ti)
            if k not in key: key[k] = len(idx); idx.append(k)
            q.append(key[k])
        for i in range(1, len(q) - 1): out.append([q[0], q[i], q[i + 1]])
    vi = np.array([k[0] for k in idx]); ti = np.array([k[1] for k in idx])
    return M(v[vi].copy(), N[vi].copy(), T[ti % len(T)].copy(), W[vi].copy(), np.array(out)), vi
def clip(m, f):
    """keep the part of the mesh where the scalar field f >= 0, cutting triangles exactly on the line"""
    p, n, uv, w = list(m.p), list(m.n), list(m.uv), list(m.w); fl = list(f); cut = {}; out = []
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in cut:
            a, b = k; t = fl[a] / (fl[a] - fl[b])
            for L in (p, n, uv, w): L.append(L[a] * (1 - t) + L[b] * t)
            fl.append(0.); cut[k] = len(p) - 1
        return cut[k]
    for tri in m.t:
        poly = []
        for i in range(3):
            a, b = tri[i], tri[(i + 1) % 3]
            if fl[a] >= 0: poly.append(a)
            if (fl[a] >= 0) != (fl[b] >= 0): poly.append(mid(a, b))
        for i in range(1, len(poly) - 1): out.append([poly[0], poly[i], poly[i + 1]])
    r = M(np.array(p), np.array(n), np.array(uv), np.array(w), np.array(out)); return compact(r), None
def compact(m):
    u, inv = np.unique(m.t, return_inverse=True)
    return M(m.p[u], m.n[u], m.uv[u], m.w[u], inv.reshape(-1, 3))
def subdivide(m):
    p, n, uv, w = list(m.p), list(m.n), list(m.uv), list(m.w); c = {}; out = []
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in c:
            for L in (p, n, uv, w): L.append((L[a] + L[b]) / 2)
            c[k] = len(p) - 1
        return c[k]
    for a, b, d in m.t:
        x, y, z = mid(a, b), mid(b, d), mid(d, a); out += [[a, x, z], [x, b, y], [z, y, d], [x, y, z]]
    return M(np.array(p), np.array(n), np.array(uv), np.array(w), np.array(out))
def renormal(m):
    # weld by position so seams stay smooth
    _, inv = np.unique(np.round(m.p, 4), axis=0, return_inverse=True); inv = inv.ravel()
    n = np.zeros((inv.max() + 1, 3)); a, b, c = (m.p[m.t[:, i]] for i in range(3)); fn = np.cross(b - a, c - a)
    for i in range(3): np.add.at(n, inv[m.t[:, i]], fn)
    m.n = (n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12))[inv]; return m
def join(ms):
    o = 0; t = []
    for m in ms: t.append(m.t + o); o += len(m.p)
    return M(*(np.concatenate([getattr(m, k) for m in ms]) for k in ('p', 'n', 'uv', 'w')), np.concatenate(t))
def bone(k): r = np.zeros(len(order)); r[order.index(k)] = 1; return r
def lathe(center, prof, b, seg=24, squash=(1, 1, 1), tilt=0, uvb=(0, 0, 1, 1)):
    """surface of revolution around y: prof = [(radius, y)]"""
    P, U = [], []
    for j, (r, y) in enumerate(prof):
        for i in range(seg + 1):
            a = 2 * np.pi * i / seg; P.append([r * np.sin(a) * squash[0], y * squash[1], r * np.cos(a) * squash[2]])
            U.append([uvb[0] + uvb[2] * i / seg, uvb[1] + uvb[3] * j / (len(prof) - 1)])
    P = np.array(P); c, s = np.cos(tilt), np.sin(tilt)
    P = P @ np.array([[1, 0, 0], [0, c, s], [0, -s, c]]) + center; t = []; k = seg + 1
    for j in range(len(prof) - 1):
        for i in range(seg): a = j * k + i; t += [[a, a + 1, a + k], [a + 1, a + k + 1, a + k]]
    m = M(P, P * 0, np.array(U), np.repeat((b if isinstance(b, np.ndarray) else bone(b))[None], len(P), 0), np.array(t)); return renormal(m)
def torus(c, R, r, b, squash=(1, 1, 1), tilt=0, seg=28, uvb=(0, 0, 1, 1)):
    return lathe(c, [(R + r * np.cos(a), r * np.sin(a)) for a in np.linspace(-np.pi, np.pi, 9)], b, seg, squash, tilt, uvb)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def fbm(p, f, o=4):
    """cheap value noise from sines, good enough for skin mottling"""
    r = 0; a = 1.
    for i in range(o):
        k = f * 2 ** i
        r = r + a * np.sin(p[..., 0] * k + 1.7 * i + 2 * np.sin(p[..., 1] * k * .7 + i)) * np.sin(p[..., 1] * k * 1.1 + 4 * i + 2 * np.sin(p[..., 2] * k * .8)) * np.cos(p[..., 2] * k * .9 + p[..., 0] * k * .4)
        a *= .55
    return r
def hexrgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.

# ---------- skin texture ----------
SK = 1024
def raster(vi_attr, faces):
    """interpolate per-vertex attributes into uv space"""
    from skimage.draw import polygon
    A = np.zeros((SK, SK, vi_attr.shape[1]), np.float32); mask = np.zeros((SK, SK), bool)
    for f in faces:
        for tri in ((0, 1, 2), (0, 2, 3)) if len(f) == 4 else ((0, 1, 2),):
            uv = np.array([T[f[i][1]] for i in tri]) * [SK, -SK] + [0, SK]; at = vi_attr[[f[i][0] for i in tri]]
            c = uv.mean(0); e = c + (uv - c) * 1.0 + np.sign(uv - c) * .7
            rr, cc = polygon(e[:, 1], e[:, 0], (SK, SK))
            if not len(rr): continue
            d = (uv[1, 1] - uv[2, 1]) * (uv[0, 0] - uv[2, 0]) + (uv[2, 0] - uv[1, 0]) * (uv[0, 1] - uv[2, 1])
            if abs(d) < 1e-9: continue
            x, y = cc + .5, rr + .5
            a = ((uv[1, 1] - uv[2, 1]) * (x - uv[2, 0]) + (uv[2, 0] - uv[1, 0]) * (y - uv[2, 1])) / d
            b = ((uv[2, 1] - uv[0, 1]) * (x - uv[2, 0]) + (uv[0, 0] - uv[2, 0]) * (y - uv[2, 1])) / d
            w = np.clip(np.stack([a, b, 1 - a - b], 1), 0, 1); w /= w.sum(1, keepdims=True)
            A[rr, cc] = w @ at; mask[rr, cc] = True
    return A, mask
def mag(p):
    if '*' in p: return mag(p.replace('*', 'l-')) + mag(p.replace('*', 'r-'))
    m = np.linalg.norm(target(p), axis=1); return m / m.max()
def ao(v, faces):
    """curvature-based darkening for creases"""
    q = np.array([[c[0] for c in f] for f in faces]); nb = np.zeros_like(v); cnt = np.zeros(len(v))
    for i in range(4):
        a, b = q[:, i], q[:, (i + 1) % 4]
        np.add.at(nb, a, v[b]); np.add.at(nb, b, v[a]); np.add.at(cnt, a, 1); np.add.at(cnt, b, 1)
    cnt[cnt == 0] = 1; d = nb / cnt[:, None] - v; k = (d * N).sum(1)
    for _ in range(3):
        s = np.zeros(len(v))
        for i in range(4):
            a, b = q[:, i], q[:, (i + 1) % 4]; np.add.at(s, a, k[b]); np.add.at(s, b, k[a])
        k = .5 * k + .5 * s / cnt
    return k
def skin(c, v, L):
    body = G['body']
    brow = np.minimum(1, mag('eyebrows/eyebrows-trans-up') * 1.0)
    lipU, lipL = mag('mouth/mouth-upperlip-volume-incr'), mag('mouth/mouth-lowerlip-volume-incr')
    cheek = mag('cheek/*cheek-volume-incr')
    k = ao(v, body)
    A, mask = raster(np.column_stack([V, brow, lipU, lipL, cheek, k, N]), body)
    P = A[..., :3]; x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]
    base = hexrgb(c['skin']); col = np.ones((SK, SK, 3)) * base
    n1 = fbm(P, 2.1)[..., None]; n2 = fbm(P, 17.)[..., None]
    col *= 1 + .05 * n1 + .035 * n2 + rng.normal(0, .018, (SK, SK, 1))
    kk = np.clip(A[..., 7:8] * 9, -.35, .5); col *= 1 - np.clip(kk, 0, 1) * np.array([.55, .7, .75]) - np.minimum(kk, 0) * .25
    up = A[..., 9:10]; col *= 1 + .06 * up                                  # sun on upward faces
    head = smooth(6.1, 6.5, y)
    # redder cheeks, nose, ears, knuckles; darker eye sockets
    red = np.clip(A[..., 6], 0, 1) * .5 * head + np.exp(-((x) ** 2 + (y - 7.0) ** 2) / .03) * .4 * (z > 1.4)
    col *= 1 + red[..., None] * np.array([.10, -.05, -.05])
    eye = np.exp(-(((x - .31) / .26) ** 2 + ((y - 7.27) / .15) ** 2)) * (z > 1.0); col *= 1 - eye[..., None] * np.array([.26, .30, .30])
    lash = np.exp(-(((x - .32) / .17) ** 2 + ((y - 7.29) / .062) ** 2) ** 2) * (z > 1.18); col *= 1 - .55 * lash[..., None]
    lip = np.clip((np.maximum(A[..., 4], A[..., 5]) - .22) * 3.2, 0, 1) * (z > 1.25) * head
    lc = hexrgb(c.get('lip', '#7d4038')); col = col * (1 - lip[..., None] * .75) + lc * (1 + .05 * n2) * lip[..., None] * .75
    dark = hexrgb(c['hair'])
    # brows: arc in rest-pose space drawn as hairs
    bx = (x - .33) / .27; by = 7.50 + .035 * (1 - bx ** 2) - .03 * np.clip(bx, 0, 1); th = .045 * (1 - .45 * np.clip(bx, -1, 1)) * c.get('brow', 1)
    hair = .6 + .4 * np.sin(P[..., 0] * 170 + (y - 7.5) * 130 * np.sign(P[..., 0]) + 3 * fbm(P, 30, 2))
    b = np.clip(1.25 - ((y - by) / th) ** 2, 0, 1) * np.clip((1.08 - np.abs(bx)) * 5, 0, 1) * (z > 1.0) * hair
    col = col * (1 - .85 * b[..., None]) + dark * .8 * .85 * b[..., None]
    if c.get('stubble'):
        jaw = smooth(7.02, 6.72, y - .28 * np.clip(x - .3, 0, 1)) * smooth(6.05, 6.25, y) * smooth(-.1, .35, z) * (1 - lip)
        mo = np.exp(-(((y - 6.76) / .045) ** 2) - (x / .30) ** 4) * (z > 1.3) * (1 - lip); s = np.clip(np.maximum(jaw, mo * 1.2), 0, 1) * c['stubble'] * (.75 + .25 * np.sign(rng.normal(size=(SK, SK))))
        col = col * (1 - s[..., None]) + (dark * .7 + base * .15) * s[..., None]
    if c['sex'] == 'male' and c.get('mous'):
        mo = np.clip(1.3 - ((y - (6.77 - .35 * x ** 2)) / .048) ** 2, 0, 1) * np.clip((.31 - x) * 9, 0, 1) * (z > 1.25); col = col * (1 - .85 * mo[..., None]) + dark * .75 * (.7 + .3 * hair[..., None]) * .85 * mo[..., None]
    sc = np.clip(L['hairf_tex'](P) * 6 + .5, 0, 1) * (.3 if c.get('bald') else 1); col = col * (1 - sc[..., None] * .9) + dark * .6 * sc[..., None] * .9
    nails = 0
    if c.get('mark'):                                                          # bead/clay forehead mark is left out on purpose
        pass
    img = np.clip(col, 0, 1)
    im = (img * 255).astype(np.uint8); import cv2
    im = cv2.inpaint(im, (~mask).astype(np.uint8), 3, cv2.INPAINT_TELEA) if False else dilate(im, mask)
    return Image.fromarray(im)
def dilate(im, mask):
    from scipy.ndimage import distance_transform_edt
    i = distance_transform_edt(~mask, return_distances=False, return_indices=True); return im[i[0], i[1]]

# ---------- cloth texture: v=0 hem .. v=1 waist, u around ----------
def cloth(c):
    S = 512; y, x = np.mgrid[0:S, 0:S] / S; v = 1 - y; base = hexrgb(c['cloth'][0]); band = hexrgb(c['cloth'][1]); acc = hexrgb(c['cloth'][2])
    col = np.ones((S, S, 3)) * base
    fold = np.sin(x * 2 * np.pi * 6 + 1.5 * np.sin(v * 5)) * .5 + .3 * np.sin(x * 2 * np.pi * 15 + 2 * np.sin(v * 3 + 1))
    def stripe(a, b, k, pat=None):
        m = ((v > a) & (v < b)).astype(float)
        if pat is not None: m = m * pat
        nonlocal col; col = col * (1 - m[..., None]) + k * m[..., None]
    if c.get('plain') is None:
        stripe(.02, .115, band); stripe(.035, .044, acc); stripe(.091, .10, acc)
        d = np.abs(((x * 32) % 1) - .5) + np.abs((v - .0675) / .031 * .5); stripe(.044, .091, acc, (d < .33) * 1.); stripe(.135, .143, band)
    weave = 1 + .045 * np.sin(x * S * np.pi * .5) * 1 + .045 * np.sin(y * S * np.pi * .5) + rng.normal(0, .035, (S, S))
    slub = np.repeat(rng.normal(0, .035, (S // 2, 1)), 2, 0) + np.repeat(rng.normal(0, .03, (1, S // 2)), 2, 1)
    dirt = smooth(.25, 0, v) * .16
    col = col * (weave + slub)[..., None] * (1 + .10 * fold[..., None] * (1 - v[..., None] * .5)) * (1 - dirt[..., None] * np.array([.6, .9, 1.2]))
    # right strip (u .9-1) unused by body; keep simple
    return Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8))

def hairtex():
    S = 256; x = np.arange(S); a = np.zeros(S)
    for f in (3, 7, 13, 29, 53, 90): a += np.sin(x / S * 2 * np.pi * f + rng.uniform(0, 6)) / f ** .35
    a = (a - a.min()) / np.ptp(a); im = np.repeat(a[None], S, 0)
    y = np.arange(S)[:, None] / S; im = np.array([np.roll(im[j], int(6 * np.sin(j / S * 2 * np.pi))) for j in range(S)])
    im = .62 + .38 * im * (.85 + .15 * np.sin(y * 2 * np.pi)); im = im * (1 + rng.normal(0, .05, (S, S)))
    return Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).convert('RGB')

F1 = {'nose/nose-nostrils-width-incr': .35, 'chin/chin-width-incr': .3, 'eyebrows/eyebrows-trans-down': .25, 'mouth/mouth-lowerlip-volume-incr': .35, 'head/head-oval': .4}
F2 = {'nose/nose-hump-incr': .5, 'cheek/*cheek-bones-incr': .5, 'chin/chin-prominent-incr': .4, 'head/head-rectangular': .5, 'mouth/mouth-angles-up': .3}
F3 = {'nose/nose-scale-horiz-incr': .5, 'head/head-round': .6, 'cheek/*cheek-volume-incr': .5, 'mouth/mouth-lowerlip-volume-incr': .5}
W1 = {'mouth/mouth-lowerlip-volume-incr': .4, 'mouth/mouth-angles-up': .3, 'head/head-oval': .6, 'cheek/*cheek-bones-incr': .3}
W2 = {'head/head-round': .6, 'cheek/*cheek-volume-incr': .4, 'nose/nose-nostrils-width-incr': .3, 'mouth/mouth-angles-up': .5}
W3 = {'nose/nose-hump-incr': .3, 'chin/chin-prominent-incr': .3, 'head/head-rectangular': .3, 'mouth/mouth-lowerlip-volume-incr': .6, 'eyebrows/eyebrows-trans-down': .2}
def pl(sex, f, tall, **k): return dict(tall=tall, player=1, sex=sex, age=.12, muscle=.25 if sex == 'male' else 0, weight=-.25 if sex == 'male' else -.1, skin='#b9835c', hair='#17110d', cloth=['#d9c9a4', '#8c3b22', '#e8d8a8'], hem=-4.6 if sex == 'male' else -7.0, shawl=None if sex == 'male' else 'wrap', stubble=.18 if sex == 'male' else 0, mous=0, face=f, brow=1 if sex == 'male' else .8, ear=0 if sex == 'male' else 1, **k)
PEOPLE = {
 'pm1': pl('male', F1, 1.70), 'pm2': pl('male', F2, 1.72), 'pm3': pl('male', F3, 1.68), 'pf1': pl('female', W1, 1.58), 'pf2': pl('female', W2, 1.56), 'pf3': pl('female', W3, 1.60),
 'potter': dict(tall=1.55, sex='female', age=.55, muscle=.1, weight=-.1, skin='#92623f', hair='#2a211c', cloth=['#7d6a3c', '#4a3a1c', '#c8a860'], hem=-6.6, shawl='wrap', bun='crown', brow=.9, ear=1, face=W3),
 'fisherman': dict(tall=1.65, sex='male', age=.6, muscle=.3, weight=-.6, skin='#7c4f35', hair='#5a5048', cloth=['#5f7a78', '#2f4a4c', '#c9c09a'], hem=-3.4, shawl=None, bun='nape', stubble=.6, mous=1, beard=.45, face={'nose/nose-scale-horiz-incr': .3, 'cheek/*cheek-inner-decr': .5, 'head/head-age-incr': .4, 'eyes/*eye-bag-incr': .4}),
 'carpenter': dict(tall=1.69, sex='male', age=.28, muscle=.55, weight=0, skin='#9a6846', hair='#15100c', cloth=['#8f7a52', '#5a4426', '#d8c08a'], hem=-3.9, shawl=None, bun='nape', stubble=.55, mous=1, face=F2),
 'monk': dict(tall=1.66, sex='male', age=.75, muscle=-.3, weight=-.2, skin='#a5744f', hair='#6a6058', cloth=['#c8761f', '#a85c14', '#c8761f'], plain=1, hem=-7.4, shawl='monk', bun=None, bald=1, stubble=0, mous=0, face={'head/head-oval': .5, 'head/head-age-incr': .3, 'mouth/mouth-angles-up': .5, 'eyes/*eye-bag-incr': .3}),
 'boy': dict(tall=1.22, child=1, sex='male', age=0, muscle=0, weight=0, skin='#a06c48', hair='#17110d', cloth=['#c79a3e', '#7a4a1c', '#f0dca0'], hem=-5.2, shawl='robe', bun=None, brow=.8, face={}),
 'girl': dict(tall=1.18, child=1, sex='female', age=0, muscle=0, weight=0, skin='#a87550', hair='#17110d', cloth=['#a8402c', '#6a1f18', '#f0c868'], hem=-6.8, shawl='wrap', bun='nape', brow=.7, ear=1, face={}),
 'trader': dict(tall=1.67, sex='male', age=.5, muscle=-.1, weight=.75, skin='#a06d49', hair='#1c1512', cloth=['#3f5f78', '#c99a3a', '#f0dca0'], hem=-6.8, shawl='robe', bun=None, turban='#a8322a', stubble=.4, mous=1, ear=1, neck=1, arm=1, face=F3),
 'foreman': dict(tall=1.71, sex='male', age=.45, muscle=.5, weight=.2, skin='#84553a', hair='#14100d', cloth=['#b9a47a', '#8a4a24', '#e0cc98'], hem=-4.4, shawl='sash', bun=None, turban='#c9b382', stubble=.6, mous=1, face={'head/head-square': .5, 'chin/chin-width-incr': .4, 'nose/nose-scale-horiz-incr': .4}),
 'officer': dict(tall=1.70, sex='male', age=.68, muscle=0, weight=.15, skin='#ab7a55', hair='#8a8078', cloth=['#efe6cc', '#8f2a20', '#d8a33c'], hem=-7.0, shawl='robe', bun='crown', stubble=.2, mous=1, brow=1.1, ear=1, neck=1, arm=1, face=F2),
 'flower': dict(tall=1.57, sex='female', age=.1, muscle=0, weight=-.2, skin='#9f6c49', hair='#17110d', cloth=['#d9a8a0', '#8f3040', '#f6e4b8'], hem=-7.0, shawl='wrap', bun='low', brow=.8, ear=1, neck=1, face=W1),
 'elder':      dict(tall=1.6, sex='male', age=.93, muscle=-.35, weight=-.35, height=-.25, skin='#9c6c4c', hair='#c9c2b6', cloth=['#ece4d0', '#c9a35a', '#a8743a'], hem=-6.6, shawl='robe', bun='nape', stubble=.75, mous=1, beard=1, brow=1.25,
                    face={'nose/nose-hump-incr': .5, 'nose/nose-scale-vert-incr': .4, 'head/head-age-incr': .6, 'head/head-rectangular': .4, 'eyes/*eye-bag-incr': .6}),
 'shopkeeper': dict(tall=1.56, sex='female', age=.42, muscle=-.1, weight=.35, height=-.15, skin='#b07c58', hair='#1a120e', lip='#8a3f38', cloth=['#b5502b', '#5a1f1a', '#e3b55c'], hem=-7.2, shawl='wrap', bun='low', brow=.8, ear=1, neck=1,
                    face={'nose/nose-nostrils-width-incr': .2, 'mouth/mouth-lowerlip-volume-incr': .4, 'mouth/mouth-angles-up': .5, 'head/head-round': .4, 'cheek/*cheek-volume-incr': .4}),
 'farmer':     dict(tall=1.66, sex='male', age=.45, muscle=.35, weight=-.55, height=0, skin='#8a5a3b', hair='#1c1512', cloth=['#a08a64', '#5d4a32', '#c9b382'], hem=-3.6, shawl=None, bun=None, turban='#b9784a', stubble=.5, mous=1,
                    face={'nose/nose-scale-horiz-incr': .4, 'cheek/*cheek-bones-incr': .6, 'cheek/*cheek-inner-decr': .4, 'chin/chin-prominent-incr': .4, 'nose/nose-flaring-incr': .4}),
 'blacksmith': dict(tall=1.74, sex='male', age=.32, muscle=.85, weight=.12, height=.2, skin='#92603f', hair='#14100d', cloth=['#5b4334', '#2f2119', '#8c6a46'], hem=-4.0, shawl=None, bun='crown', stubble=.85, mous=1, beard=.7, brow=1.3, apron=1,
                    face={'head/head-square': .6, 'nose/nose-scale-horiz-incr': .6, 'chin/chin-width-incr': .6, 'eyebrows/eyebrows-trans-down': .5}),
 'guard':      dict(tall=1.78, sex='male', age=.15, muscle=.6, weight=-.1, height=.45, skin='#a06d49', hair='#120d0a', cloth=['#8f2a20', '#c99a3a', '#4a120e'], hem=-4.3, shawl='sash', bun=None, turban='#e6d9b8', stubble=.3, mous=1, brow=1.2, ear=1, arm=1, neck=1,
                    face={'head/head-rectangular': .5, 'nose/nose-hump-incr': .4, 'chin/chin-prominent-incr': .4, 'eyebrows/eyebrows-trans-down': .4, 'mouth/mouth-angles-down': .3}),
}

def simplify(m, ntri):
    if len(m.t) <= ntri: return m
    with tempfile.TemporaryDirectory() as d:
        m.p.astype('<f4').tofile(d + '/p'); np.column_stack([m.n, m.uv * 2]).astype('<f4').tofile(d + '/a'); m.t.astype('<u4').tofile(d + '/i')
        subprocess.check_call(['node', HERE + '/simplify.mjs', d, str(ntri * 3)]); t = np.fromfile(d + '/o', '<u4').reshape(-1, 3)
    return compact(M(m.p, m.n, m.uv, m.w, t))

def pack(m):
    lo, hi = m.p.min(0), m.p.max(0); q = np.round((m.p - lo) / (hi - lo + 1e-9) * 65535).astype('<u2')
    uvlo, uvhi = m.uv.min(0), m.uv.max(0); uq = np.round((m.uv - uvlo) / (uvhi - uvlo + 1e-9) * 65535).astype('<u2')
    ji = np.argsort(-m.w, 1)[:, :4]; jw = np.take_along_axis(m.w, ji, 1); jw /= jw.sum(1, keepdims=True); jq = np.round(jw * 255).astype(int); jq[:, 0] += 255 - jq.sum(1)
    b = lambda a: base64.b64encode(a.tobytes()).decode()
    assert len(m.p) < 65536
    return dict(n=len(m.p), lo=lo.tolist(), hi=hi.tolist(), uvlo=uvlo.tolist(), uvhi=uvhi.tolist(), p=b(q), nrm=b(np.round(m.n * 127).astype('i1')), uv=b(uq), j=b(ji.astype('u1')), w=b(jq.astype('u1')), i=b(m.t.astype('<u2')))

def build(name, c):
    global N
    v = shape(c); v *= c['tall'] * 10 / np.ptp(v[:13380][:, 1]); alltri = np.array([[f[a][0] for a in t] for g, fs in G.items() if not g.startswith('joint') for f in fs for t in ((0, 1, 2), (0, 2, 3))])
    N = normals(v, alltri)
    # landmarks: rest-pose (V) coordinates are the same for every body, so all cutting is done there
    J = {}
    for b in order:
        h = rig[b]['head']; J[b] = v[JOINT[h['cube_name']]].mean(0) if h.get('cube_name') else None
    J['Neck1'] = (J['Neck'] + J['Head']) / 2
    headtop = v[:13380][V[:13380, 1].argmax()]
    # ---- hair field: >0 on the scalp
    turb = c.get('turban')
    def hairf(P):
        x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]
        front = y - (7.86 + .0 * x) + .10 * (x / .5) ** 2                       # forehead line
        temple = .34 - (z - .30) - .0 * y + np.clip(y - 7.35, -1, 1) * .55        # behind the temple
        nape = y - 6.62 - np.clip(z + .35, 0, 1.2) * .55
        r = np.minimum(np.where(z > .85, front, np.maximum(front, temple)), nape)
        earz = ((z - .30) / .27) ** 2 + ((y - 7.12) / .36) ** 2
        ear = np.where(x > .55, (np.sqrt(earz) - 1) * .3, 1)
        return np.minimum(np.minimum(r, ear), (y - 6.3))
    L = dict(hairf_tex=lambda P: np.where(P[..., 1] > 6.35, hairf(P), -1))
    hem, waist = c['hem'], .95 if c['sex'] == 'male' else 1.1
    rise = lambda r: waist + .45 * smooth(.3, -.8, r[..., 2])                 # cloth sits higher at the back
    parts = {}
    # ---- skin
    def keep(ids):
        p = V[ids]
        if (p[:, 1] < waist - .3).all() and (p[:, 1] > hem + .9).all() and (np.abs(p[:, 0]) < 2.3).all(): return False
        if (hairf(p) > .16).all() and not c.get('bald'): return False
        return True
    body, vi = from_group(v, G['body'], keep)
    hd = V[vi][:, 1]; th = hd[body.t].mean(1) > 6.2
    a, b = compact(M(body.p, body.n, body.uv, body.w, body.t[th])), compact(M(body.p, body.n, body.uv, body.w, body.t[~th]))
    lashes = [from_group(v, G[g])[0] for g in G if 'eyelash' in g]
    parts['skin'] = join([simplify(a, 4600), simplify(b, 5200)])
    # ---- lower cloth
    cl = []
    sk, vi = from_group(v, G['helper-skirt']); R = V[vi].copy(); R0 = M(R, sk.n, sk.uv, sk.w, sk.t)
    def cut(m, vi, f):
        tag = V[vi]; mm = M(np.column_stack([m.p, tag]), m.n, m.uv, m.w, m.t); r, _ = clip(mm, f(tag)); rest = r.p[:, 3:]; r.p = r.p[:, :3]; return r, rest
    def lower(top, bottom, off, pleat, vr):
        m = M(np.column_stack([sk.p, V[vi]]), sk.n, sk.uv, sk.w, sk.t); m = subdivide(m)
        m, _ = clip(m, top - waist + rise(m.p[:, 3:]) - m.p[:, 4]); lowb = bottom + (rise(m.p[:, 3:]) - waist if bottom > waist - 2 else 0); m, _ = clip(m, m.p[:, 4] - lowb)
        rest = m.p[:, 3:]; p = m.p[:, :3]; cx = p[:, [0, 2]] - np.array([0, J['Hips'][2]]); ang = np.arctan2(cx[:, 0], cx[:, 1]); t = np.clip((top - waist + rise(rest) - rest[:, 1]) / (top - bottom), 0, 1)
        nn = m.n.copy(); nn[:, 1] *= .2; nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
        fr = np.exp(-(ang / .55) ** 2)
        d = off + pleat * t ** .7 * (np.sin(ang * 13 + 1.2 * np.sin(t * 3)) * .5 + np.sin(ang * 5 + 1) * .5 + fr * np.sin(ang * 26) * .9)
        p = p + nn * d[:, None]
        m.p = p; m.uv = np.column_stack([ang / (2 * np.pi) * 2, vr[0] + (vr[1] - vr[0]) * (1 - t)])
        # keep uv seam tidy: triangles crossing the back seam get shifted copies
        fix_seam(m, 2.); return renormal(m)
    def fix_seam(m, per):
        t = m.t.copy(); u = m.uv[:, 0][t]; bad = np.ptp(u, axis=1) > per / 2; extra = {}
        P, NN, U, WW = [m.p], [m.n], [m.uv], [m.w]; n = len(m.p)
        for k in np.where(bad)[0]:
            for i in range(3):
                q = t[k, i]
                if m.uv[q, 0] < 0:
                    if q not in extra: extra[q] = n; n += 1
                    t[k, i] = extra[q]
        if extra:
            q = np.array(list(extra)); P.append(m.p[q]); NN.append(m.n[q]); U.append(m.uv[q] + [per, 0]); WW.append(m.w[q])
        m.p, m.n, m.uv, m.w, m.t = np.concatenate(P), np.concatenate(NN), np.concatenate(U), np.concatenate(WW), t
    cl.append(lower(waist, hem, .08, .13 if c['sex'] == 'male' else .10, (0, .92)))
    cl.append(lower(waist + .05, waist - .85, .17, .05, (.55, .95)))                    # folded-over top
    # ---- upper cloth from the 'tights' helper
    tg, tvi = from_group(v, G['helper-tights'])
    def upper(f, off, uvf, thick=.04):
        m = M(np.column_stack([tg.p, V[tvi]]), tg.n, tg.uv, tg.w, tg.t); m = subdivide(m); fv = f(m.p[:, 3:]); m, _ = clip(m, fv)
        rest = m.p[:, 3:]; ff = f(rest); m.p = m.p[:, :3] + m.n * (off + thick * smooth(0, .12, ff) + .035 * np.sin(rest[:, 1] * 9 + rest[:, 0] * 4) * smooth(0, .2, ff))[:, None]; m.uv = uvf(rest, ff); return renormal(m)
    if c.get('shawl') == 'wrap':                                                        # breast cloth
        f = lambda r: np.minimum(np.minimum(4.02 - .10 * np.abs(r[:, 0]) - r[:, 1], r[:, 1] - 1.75), 1.75 - np.abs(r[:, 0]))
        cl.append(upper(f, .07, lambda r, ff: np.column_stack([np.arctan2(r[:, 0], r[:, 2]) / np.pi, .13 - .125 * smooth(1.75, 4.0, r[:, 1]) + .0])))
    def strip():
        w = {'monk': 1.75, 'robe': .95, 'sash': .28, 'wrap': .55}[c['shawl']]
        # plane through left shoulder (x+) and right hip (x-)
        nrm = np.array([.80, -.60]); d0 = {'monk': -1.0, 'robe': -.55, 'sash': -1.0, 'wrap': -1.1}[c['shawl']]
        f = lambda r: np.minimum(np.minimum(w - np.abs(r[:, 0] * nrm[0] + r[:, 1] * nrm[1] - d0 + .0), r[:, 1] - .45), np.minimum(1.95 - np.abs(r[:, 0]), 5.6 - r[:, 1]))
        def uvf(r, ff):
            s = r[:, 0] * nrm[0] + r[:, 1] * nrm[1] - d0; along = r[:, 0] * nrm[1] - r[:, 1] * nrm[0]
            return np.column_stack([along / 6, .02 + .9 * (s + w) / (2 * w) * (.55 if c['shawl'] in ('robe', 'monk') else .12)])
        cl.append(upper(f, .13 if c['shawl'] == 'wrap' else .10, uvf, .07))
        return
    if c.get('shawl') in ('robe', 'sash', 'wrap', 'monk'): strip()
    if c.get('player'):
        for nm in (('robe', 'sash') if c['sex'] == 'male' else ()):
            keepc, cl = cl, []; c['shawl'] = nm; strip(); parts['top_' + nm] = join(cl); cl = keepc
        c['shawl'] = 'wrap' if c['sex'] == 'female' else None
    if c.get('apron'):                                                                   # leather apron: a cut of the skirt front
        m = lower(waist + .12, hem - .55, .26, .02, (.2, .9)); a = np.arctan2(m.p[:, 0], m.p[:, 2] - J['Hips'][2]); m, _ = clip(m, .95 - np.abs(a)); m.uv[:, 1] = .3 + m.uv[:, 1] * .3; apron = renormal(m)
    # waist knot
    parts['cloth'] = join(cl)
    # ---- hair / beard / turban (tinted, one texture)
    def hairset(style, turb, beard):
      H = []
      hc = (J['Head'] + headtop) / 2
      bun = {'nape': (-.05, -.98), 'low': (-.42, -1.0), 'crown': (.80, -.42), None: (0, -.9), 'beardonly': (0, -.9)}[style]
      bp = np.array([0, hc[1] + bun[0], hc[2] + bun[1] * .92])
      if style != 'beardonly':
          hm, hvi = from_group(v, G['body'], lambda ids: (hairf(V[ids]) > -.25).any() and V[ids][:, 1].min() > 6.2)
          m = M(np.column_stack([hm.p, V[hvi]]), hm.n, hm.uv, hm.w, hm.t); m, _ = clip(m, hairf(m.p[:, 3:])); rest = m.p[:, 3:]; ff = hairf(rest)
          q = m.p[:, :3]; d = q - bp; axis = np.array([0, .25, 1.]); axis /= np.linalg.norm(axis); s = d @ axis; pr = d - s[:, None] * axis
          ang = np.arctan2(pr[:, 0], pr[:, 1]); m.uv = np.column_stack([ang / np.pi * 2.5, np.linalg.norm(d, axis=1) * .3])
          m.p = q + m.n * (.012 + (.17 if not turb else .03) * smooth(0, .35, ff) + .02 * np.sin(ang * 22) * smooth(.02, .3, ff))[:, None]; fix_seam(m, 5.); H.append(simplify(renormal(m), 1500))
      if style and style != 'beardonly' and not turb:
          r = {'nape': .36, 'low': .47, 'crown': .36}[style]
          H.append(lathe(bp, [(r * np.sin(a) * (1 + .05 * np.sin(6 * a)), -r * np.cos(a)) for a in np.linspace(.02, np.pi - .02, 12)], 'Head', 20, (1, .95, .8), .25, (0, 0, 2.5, 1)))
          H.append(torus(bp + (hc - bp) * .42, r * .62, .06, 'Head', tilt=np.pi / 2, uvb=(0, 0, 3, .3)))
      if beard:
          bl = beard; tgt = lambda P: np.minimum(np.minimum(smooth(6.92, 6.50, P[:, 1] - .50 * np.clip(np.abs(P[:, 0]) - .3, 0, 1)) - .35, (P[:, 2] - .18) * 1.2), (P[:, 1] - 6.05) * 1.) - .9 * np.exp(-((P[:, 0] / .25) ** 2 + ((P[:, 1] - 6.635) / .125) ** 2) ** 2)
          hm, hvi = from_group(v, G['body'], lambda ids: V[ids][:, 1].min() > 5.9 and V[ids][:, 1].max() < 7.4 and (tgt(V[ids]) > -.3).any() and V[ids][:, 2].min() > .1 and V[ids][:,2].max() < 9)
          m = M(np.column_stack([hm.p, V[hvi]]), hm.n, hm.uv, hm.w, hm.t); m = subdivide(m); m, _ = clip(m, tgt(m.p[:, 3:])); rest = m.p[:, 3:]; ff = tgt(rest); q = m.p[:, :3]
          front = smooth(.75, 1.35, rest[:, 2]); low = smooth(6.85, 6.35, rest[:, 1]); grow = smooth(0, .3, ff)
          m.uv = np.column_stack([rest[:, 0] * 2.2, rest[:, 1] * .8])
          m.p = q + m.n * (.01 + .10 * bl * grow)[:, None] + np.outer(grow * front * low, [0, -.55 * bl * bl, .16 * bl]); m.p += m.n * (.02 * np.sin(rest[:, 0] * 60) * grow)[:, None]; H.append(simplify(renormal(m), 1300))
      return join(H)
    if c.get('player'):
        parts['hair_nape'] = hairset('nape' if c['sex'] == 'male' else 'low', None, 0); parts['hair_crown'] = hairset('crown', None, 0); parts['hair_short'] = hairset(None, None, 0)
        if c['sex'] == 'male': parts['beard'] = hairset('beardonly', None, .5)
    elif not c.get('bald'): parts['hair'] = hairset(c.get('bun'), turb, c.get('beard'))
    # ---- accessories: colour per part comes from vertex tint, written as uv.x picking a swatch
    acc = []
    def sw(m, i): m.uv = np.column_stack([np.full(len(m.p), (i + .5) / 8), .05 + .9 * (m.uv[:, 1] - m.uv[:, 1].min()) / (np.ptp(m.uv[:, 1]) + 1e-9)]); return m
    for g in lashes: acc.append(sw(g, 0))
    if turb:
        hw = v[:13380][(V[:13380, 1] > 7.6)]; rx = np.abs(hw[:, 0]).max(); zc = (hw[:, 2].max() + hw[:, 2].min()) / 2; rz = np.ptp(hw[:, 2]) / 2; y0 = v[np.argmin(np.linalg.norm(V[:13380] - [0, 7.9, 1.3], axis=1))][1]
        for i, (dy, R, r, ti, yaw) in enumerate([(.00, 1.0, .15, .16, 0), (.17, .99, .16, -.05, 1), (.33, .90, .17, .10, 2), (.47, .74, .17, -.04, 3)]):
            t = lathe(np.array([.02 * np.sin(yaw * 2), y0 + dy, zc - .02]), [(R + (r / rx) * np.cos(a) * 1.0, r * np.sin(a) * (1 + .1 * np.sin(yaw))) for a in np.linspace(-np.pi, np.pi, 9)], 'Head', 30, (rx * 1.0, 1, rz * 1.0), ti)
            a = np.arctan2(t.p[:, 0], t.p[:, 2]); t.p[:, 1] += .035 * np.sin(a * 2 + yaw * 2) ; t.uv[:, 1] = np.abs(np.sin(a * 9 + t.uv[:, 1] * 9 + yaw)); acc.append(sw(renormal(t), 1))
        acc.append(sw(lathe(np.array([0, y0 + .42, zc]), [(.02, .30), (.4, .27), (.7, .14), (.85, 0)][::-1], 'Head', 24, (rx, 1, rz), 0), 1))
        acc.append(sw(lathe(np.array([rx * .72, y0 + .1, zc - rz * .85]), [(.02, -.55), (.12, -.5), (.13, -.1), (.08, .1), (.02, .15)], 'Head', 10, (1, 1, .5), .2), 1))
    if c.get('ear'):
        for s in (1, -1):
            q = np.abs(V[:13380] - [s * .82, 6.86, .42]).sum(1); e = v[np.argmin(q)]; acc.append(sw(torus(e + [s * .03, -.07, 0], .085, .03, 'Head', tilt=np.pi / 2 + .0, seg=14), 2))
    if c.get('neck'):
        ring = []; cc = np.array([0, 0, 0.]);
        for a in np.linspace(0, 2 * np.pi, 72, endpoint=False):
            tv = np.array([np.sin(a) * .98, 5.42 - .62 * max(0, np.cos(a)) ** 1.5 + .12 * max(0, -np.cos(a)), .10 + np.cos(a) * .9]); i = np.argmin(np.linalg.norm(V[:13380] - tv, axis=1)); ring.append((v[i] + N[i] * .06, W[i]))
        P = np.array([r[0] for r in ring]); 
        for _ in range(3): P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4
        for p, r in zip(P, ring): acc.append(sw(lathe(p, [(.001, -.062), (.062, 0), (.001, .062)], r[1], 6), 2 if c['sex'] == 'male' else 3))
    if c.get('arm'):
        for s, S_ in ((1, 'Left'), (-1, 'Right')):
            a, b = J[S_ + 'Arm'], J[S_ + 'ForeArm']; cc = a + (b - a) * .55; ax = (b - a) / np.linalg.norm(b - a)
            sel = v[:13380][(np.abs((v[:13380] - cc) @ ax) < .12) & (np.linalg.norm(v[:13380] - cc, axis=1) < 1.)]; rad = np.linalg.norm((sel - cc) - ((sel - cc) @ ax)[:, None] * ax, axis=1).mean(); cc = cc + ((sel - cc) - ((sel - cc) @ ax)[:, None] * ax).mean(0)
            t = torus(np.zeros(3), rad + .03, .055, S_ + 'Arm', seg=20); y = np.array([0, 1, 0]); vv = np.cross(y, ax); k = 1 / (1 + y @ ax); K = np.array([[0, -vv[2], vv[1]], [vv[2], 0, -vv[0]], [-vv[1], vv[0], 0]]); Rm = np.eye(3) + K + K @ K * k; t.p = t.p @ Rm.T + cc; acc.append(sw(renormal(t), 2))
    if c.get('apron'): acc.append(sw(apron, 4))
    # belt
    m = lower(waist - .02, waist - .30, .24, .02, (0, 1)); acc.append(sw(m, 5))
    # eyes
    eyes = []
    for s, gname in ((1, 'helper-l-eye'), (-1, 'helper-r-eye')):
        ids = np.unique([k[0] for f in G[gname] for k in f]); c0 = (v[ids].max(0) + v[ids].min(0)) / 2; R = np.ptp(v[ids][:, 1]) / 2
        P, U, t = [], [], []; n, k = 10, 16
        for j in range(n + 1):
            th_ = j / n * 1.75
            for i in range(k + 1): a = 2 * np.pi * i / k; P.append(c0 + R * np.array([np.sin(th_) * np.cos(a), np.sin(th_) * np.sin(a), np.cos(th_)])); U.append([.75 + .245 * (th_ / 1.75) * np.cos(a) + 0, .5 + .49 * (th_ / 1.75) * np.sin(a)])
        for j in range(n):
            for i in range(k): a = j * (k + 1) + i; t += [[a, a + k + 1, a + 1], [a + 1, a + k + 1, a + k + 2]]
        m = M(np.array(P), np.zeros((len(P), 3)), np.array(U), np.repeat(bone('Head')[None], len(P), 0), np.array(t)); m.n = (m.p - c0) / R; eyes.append(m)
    A = join(acc); A.uv[:, 0] = A.uv[:, 0] * .5; parts['acc'] = join([A] + eyes)
    # accessory atlas
    S = 256; at = np.zeros((S, S, 3)); sws = ['#0d0907', turb or '#ffffff', '#d8a33c', '#a33a26', '#4a2d1b', c['cloth'][1], '#ffffff', '#ffffff']
    for i, h in enumerate(sws):
        x0 = i * 16; g_ = np.linspace(.72, 1.08, S)[:, None, None]; at[:, x0:x0 + 16] = np.clip(hexrgb(h) * g_ * (1 + rng.normal(0, .04, (S, 16, 1))), 0, 1)
    yy, xx = np.mgrid[0:S, 128:256]; r = np.hypot((xx - 192) / 62.7, (yy - 128) / 125.4) * 1.75; a = np.arctan2(yy - 128, (xx - 192) * 2)
    e = np.ones((S, 128, 3)) * [.80, .76, .70]; e *= (1 - .35 * smooth(.6, 1.3, r))[..., None]; iris = smooth(.50, .46, r)[..., None]; ic = np.array([.17, .085, .04]) * (1 + .5 * np.sin(a * 23)[..., None] * .5 + .7 * smooth(.2, .42, r)[..., None]); e = e * (1 - iris) + ic * iris
    e *= (1 - .9 * smooth(.23, .19, r) - .55 * np.exp(-((r - .485) / .035) ** 2))[..., None]; at[:, 128:] = np.clip(e, 0, 1)
    # ---- to metres, feet on the ground
    y0 = v[:13380][:, 1].min()
    for m in parts.values(): m.p = (m.p - [0, y0, 0]) * .1
    bones = [dict(n=b, p=order.index(rig[b]['parent']) if rig[b]['parent'] else -1, h=((J[b] - [0, y0, 0]) * .1).round(5).tolist()) for b in order]
    d = dict(name=name, height=float((headtop[1] - y0) * .1), bones=bones, hair=c['hair'], parts={k: pack(m) for k, m in parts.items()})
    json.dump(d, open(f'{OUT}/{name}.json', 'w'), separators=(',', ':'))
    if not c.get('player') or 1: skin(c, v, L).save(f'{OUT}/{name}_skin.jpg', quality=86); cloth(c).save(f'{OUT}/{name}_cloth.jpg', quality=84); Image.fromarray((at * 255).astype(np.uint8)).save(f'{OUT}/{name}_acc.jpg', quality=92, subsampling=0)
    print(name, {k: (len(m.p), len(m.t)) for k, m in parts.items()}, 'height %.2f' % d['height'], os.path.getsize(f'{OUT}/{name}.json') // 1024, 'KB', flush=True)

os.makedirs(OUT, exist_ok=True)
if len(sys.argv) < 5 or 'cloths' in sys.argv[4]:
    for i, k in enumerate((['#d9c9a4', '#8c3b22', '#e8d8a8'], ['#a8432a', '#4f1a14', '#e3b55c'], ['#3f5f6a', '#22343c', '#d8c490'], ['#6f7a3c', '#3a4420', '#e0cc88'], ['#c98a2c', '#7a3a14', '#f4e0a4'], ['#5d3a4a', '#2c1820', '#d8a878'])): cloth(dict(cloth=k)).save(f'{OUT}/cloth_{i}.jpg', quality=84)
hairtex().save(OUT + '/hair.jpg', quality=85)
for n in (sys.argv[4].split(',') if len(sys.argv) > 4 else PEOPLE):
    if n in PEOPLE: build(n, PEOPLE[n])
