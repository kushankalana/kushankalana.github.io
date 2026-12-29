#!/usr/bin/env python3
"""Bakes the village: height map, painted ground, tiling textures.   python3 build_world.py <out dir>
Map: x = east, -z = north, metres. The same layout.json is read by the game, so art and gameplay always agree."""
import sys, os, json, base64
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(11)
SIZE = 300; N = 301; TEX = 2048
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
L = lambda a, b, t: a + (b - a) * t
def tnoise(n, f, slope=1.8, seed=0, ax=1., ay=1.):
    """tileable noise with a 1/f spectrum starting at frequency f"""
    r = np.random.default_rng(seed); k = np.fft.fftfreq(n) * n; kx, ky = np.meshgrid(k / ax, k / ay); m = np.hypot(kx, ky); a = np.where(m >= f, (np.maximum(m, 1e-6) / f) ** -slope, 0)
    z = np.fft.ifft2(a * np.exp(2j * np.pi * r.random((n, n)))).real; return z / z.std()
def hexc(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.
def save(name, a, q=86): Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/{name}', quality=q)
def normal(name, h, k, q=88):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); save(name, n * .5 + .5, q)

# ---------------------------------------------------------------- layout
road_x = lambda z: 5 * np.sin(z / 35.)
layout = dict(size=SIZE, water=2.35, spawn=[4.5, 104, 3.14159],
  tank=dict(x=-99, z=4, rx=34, rz=58), bund=dict(x=-61, z0=-62, z1=66, h=4.3),
  paddies=[[-52, -33, -38, -14], [-31, -13, -38, -14], [-52, -33, -11, 1], [-31, -13, -11, 1], [-52, -33, 9, 30], [-31, -13, 9, 30], [-52, -33, 33, 50], [-31, -13, 33, 50]],
  houses=[dict(x=17, z=52, w=7, d=5, r=-1.57), dict(x=-14, z=66, w=6.4, d=4.8, r=1.45), dict(x=27, z=72, w=6, d=4.6, r=-2.2), dict(x=34, z=24, w=7.4, d=5.2, r=-1.75), dict(x=40, z=2, w=6.2, d=4.8, r=-1.4), dict(x=-19, z=-52, w=6.6, d=5, r=1.3), dict(x=36, z=-56, w=6.8, d=5, r=-1.1), dict(x=-16, z=-73, w=6, d=4.6, r=1.75)],
  shop=dict(x=13.5, z=20, r=-1.57), smithy=dict(x=16.5, z=-36, r=-1.57), nuga=dict(x=17, z=-6), well=dict(x=27, z=40), gate=dict(x=-1.5, z=-98), stupa=dict(x=78, z=-22), rock=dict(x=86, z=56), sluice=dict(x=-56, z=5), threshing=dict(x=-7.5, z=38))
Y, X = np.mgrid[0:N, 0:N].astype(float); x = X - SIZE / 2; z = Y - SIZE / 2
big = gaussian_filter(rng.normal(size=(N, N)), 14, mode='reflect'); big /= big.std(); mid = gaussian_filter(rng.normal(size=(N, N)), 4); mid /= mid.std()
def height(x, z, big, mid):
    edge = np.maximum(np.abs(x + 0) - 98, np.abs(z) - 104); far = S(0, 45, edge)
    h = .55 + .28 * big + .07 * mid + far * (3.2 + 2.2 * big)
    h = h + 3.6 * np.exp(-(((x - 84) / 26) ** 2 + ((z + 20) / 24) ** 2) ** 1.3) + 4.2 * np.exp(-((x - 90) / 22) ** 2 - ((z - 58) / 20) ** 2)
    st = layout['stupa']; r = np.hypot(x - st['x'], z - st['z']); h = L(4.35, h, S(13, 22, r))
    t = layout['tank']; e = np.hypot((x - t['x']) / t['rx'], (z - t['z']) / t['rz']); h = np.where(x < -50, L(h, np.maximum(h, 2.75 + .2 * big), S(1.0, 1.12, e) * S(-61, -68, x)), h)
    h = L(-.9 + 2.2 * e ** 3, h, S(.93, 1.10, e)) if True else h
    b = layout['bund']; bx = np.abs(x - b['x'] - 3 * np.sin(z / 28)); along = S(b['z0'] - 14, b['z0'], z) * S(b['z1'] + 14, b['z1'], z); h = np.maximum(h, along * (b['h'] * S(8.5, 1.8, bx)))
    pad = S(-56, -53, x) * S(-9, -12, x) * S(-43, -40, z) * S(55, 52, z); h = L(h, .42, pad)
    for a, c, d, f in layout['paddies']: h = np.where((x > a) & (x < c) & (z > d) & (z < f), .12 + (.05 if z is None else 0), h)
    can = np.minimum(np.where((x > -57) & (x < -10), np.abs(z - 5), 99), np.where((z > -40) & (z < 52), np.abs(x + 54.2), 99)); h = L(np.minimum(h, -.05), h, S(.6, 1.3, can))
    rd = np.abs(x - road_x(z)); fl = S(7, 2.5, rd) * S(150, 100, np.abs(z)); h = L(h, .52 + far * (1.5), fl)
    for q in layout['houses'] + [layout['shop'], layout['smithy']]: h = L(.62, h, S(4.6, 8.5, np.hypot(x - q['x'], z - q['z'])))
    n = layout['nuga']; h = L(.6, h, S(6, 12, np.hypot(x - n['x'], z - n['z']))); return h
H = height(x, z, big, mid)
q = np.round((H + 4) / 20 * 65535).astype('<u2'); layout['heights'] = dict(n=N, lo=-4, range=20, data=base64.b64encode(q.tobytes()).decode())

# ---------------------------------------------------------------- painted ground
n = TEX; yy, xx = np.mgrid[0:n, 0:n]; px = (xx + .5) / n * SIZE - SIZE / 2; pz = (yy + .5) / n * SIZE - SIZE / 2
samp = lambda a: map_coordinates(a, [(pz + SIZE / 2), (px + SIZE / 2)], order=1, mode='nearest'); hh = samp(H)
n1, n2, n3 = tnoise(n, 4, 1.6, 1), tnoise(n, 30, 1.4, 2), tnoise(n, 160, 1.1, 3)
wx = px + .5 * n2; wz = pz + .5 * np.roll(n2, 300, 0)
grass = L(hexc('#6f7a35'), hexc('#8d8a44'), S(-1.2, 1.4, n1)[..., None]); grass = L(grass, hexc('#4f6428'), (S(.2, 1.6, n2) * .6)[..., None])
litter = L(hexc('#5c4a2c'), hexc('#46411f'), S(-1, 1, n2)[..., None]); earth = L(hexc('#a9744a'), hexc('#8d5c38'), S(-1, 1.3, n2)[..., None]); red = L(hexc('#b5794b'), hexc('#c48f60'), S(-1, 1, n1)[..., None])
edge = np.maximum(np.abs(px) - 88, np.abs(pz) - 98); forest = S(-6, 10, edge + 4 * n1) * (1 - S(-50, -60, px) * S(70, 60, np.abs(pz - 4)))
col = L(grass, litter, forest[..., None])
def lay(m, c): 
    global col; col = L(col, c, np.clip(m, 0, 1)[..., None])
def seg(ax, az, bx, bz): t = np.clip(((wx - ax) * (bx - ax) + (wz - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1); return np.hypot(wx - ax - t * (bx - ax), wz - az - t * (bz - az))
rd = np.abs(wx - road_x(wz)); lay(S(4.4, 2.2, rd + .5 * n2), earth); lay(S(2.6, 1.4, rd + .3 * n2) * .8, red); lay(S(.35, .15, np.abs(rd - .95)) * .22, hexc('#7d5232'))
paths = [(4, 52, 13, 52), (4, 66, -10, 66), (4, 60, 24, 70), (5, 24, 30, 24), (3, 2, 37, 2), (-4, -52, -15, -52), (-4, -56, 32, -56), (-3, -73, -12, -73), (3, -2, 30, -10), (30, -10, 64, -22), (14, 38, 27, 40), (4, 36, 14, 38), (0, 5, -10, 5), (-10, 7.4, -56, 7.4), (36, -56, 60, -34), (34, 26, 60, 44), (60, 44, 80, 50), (-10, 36, 0, 36)]
for p in paths: lay(S(1.7, .7, seg(*p) + .3 * n2) * .9, earth)
for h in layout['houses'] + [layout['shop'], layout['smithy']]: lay(S(7.2, 4.2, np.hypot(wx - h['x'], wz - h['z']) + .6 * n2), red)
u = layout['nuga']; lay(S(11, 5, np.hypot(wx - u['x'], wz - u['z']) + n2), earth); lay(S(9, 3, np.hypot(wx - u['x'], wz - u['z']) + 2 * n3) * .35, hexc('#6b5a34'))
t_ = layout['threshing']; lay(S(4.6, 4.0, np.hypot(wx - t_['x'], wz - t_['z'])), hexc('#c9a26a'))
s = layout['stupa']; lay(S(15, 12.5, np.hypot(px - s['x'], pz - s['z'])), L(hexc('#d9c7a0'), hexc('#cbb58a'), S(-1, 1, n2)[..., None]))
lay(S(2.6, 2.9, 99 - 0 * px) * 0, earth)
wet = S(2.95, 2.2, hh) * S(-62, -66, px); lay(wet, L(hexc('#6d5637'), hexc('#4a4128'), S(2.4, .5, hh)[..., None])); lay(S(.5, .9, np.exp(-((hh - 2.75) / .22) ** 2)) * S(-64, -67, px) * .5, hexc('#66752f'))
b = np.abs(px - layout['bund']['x'] - 3 * np.sin(pz / 28)); lay(S(1.5, .8, b + .25 * n2) * S(80, 72, np.abs(pz - 2)), earth)
for a, c, d, f in layout['paddies']:
    m = (px > a) & (px < c) & (pz > d) & (pz < f); lay(m * 1., L(hexc('#5a4a30'), hexc('#4a4a2a'), S(-1, 1, n2)[..., None]))
can = np.minimum(np.where((px > -57) & (px < -10), np.abs(pz - 5), 99), np.where((pz > -40) & (pz < 52), np.abs(px + 54.2), 99)); lay(S(1.1, .7, can), hexc('#4d4229'))
gy, gx = np.gradient(gaussian_filter(hh, 2)); slope = np.hypot(gx, gy) / (SIZE / n); lay(S(.7, 1.1, slope) * .5, earth)
col *= (1 + .05 * n3 + .05 * n2)[..., None]
col = col * (1 - .10 * S(.5, 1.5, n2)[..., None]); save('ground.jpg', col, 84)

# ---------------------------------------------------------------- tiling textures
n = 512; yy, xx = np.mgrid[0:n, 0:n] / n
# ground detail: grit, tufts, pebbles (grey, multiplies the painted map)
d = .5 + .10 * tnoise(n, 24, 1.0, 5) + .05 * tnoise(n, 90, .8, 6); peb = np.zeros((n, n))
im = Image.new('L', (n, n), 0); dr = ImageDraw.Draw(im)
for _ in range(260):
    a, b, r = rng.random() * n, rng.random() * n, rng.uniform(1, 4); [dr.ellipse([a + i - r, b + j - r * .8, a + i + r, b + j + r * .8], fill=int(rng.uniform(90, 220))) for i in (-n, 0, n) for j in (-n, 0, n)]
pb = np.asarray(im.filter(ImageFilter.GaussianBlur(.8))) / 255.; g = d + .22 * (pb - .12); hgt = d + pb * .5; dx = (np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1)) * 1.6; dy = (np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)) * 1.6
Image.fromarray((np.clip(np.dstack([g, .5 + dy * .5, np.full_like(g, .5), .5 + dx * .5]), 0, 1) * 255).astype(np.uint8), 'RGBA').save(OUT + '/ground_detail.webp', quality=82, alpha_quality=80)
# mud wall: hand-smeared clay with chopped straw and hairline cracks
def cracks(n, k, seed):
    r = np.random.default_rng(seed); p = r.random((k, 2)); d1 = np.full((n, n), 9.); d2 = np.full((n, n), 9.); wxx = xx + .012 * tnoise(n, 6, 1.6, seed); wyy = yy + .012 * tnoise(n, 6, 1.6, seed + 1)
    for a, b in p:
        dx = np.abs(wxx - a); dx = np.minimum(dx, 1 - dx); dy = np.abs(wyy - b); dy = np.minimum(dy, np.abs(1 - dy)); d = np.hypot(dx, dy); d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
    return d2 - d1
cr = S(.006, .0, cracks(n, 46, 3)) * S(-.4, .9, tnoise(n, 3, 2, 8)); smear = tnoise(n, 5, 1.7, 9, 3, 1); st = Image.new('L', (n, n), 0); dr = ImageDraw.Draw(st)
for _ in range(520):
    a, b, l, t = rng.random() * n, rng.random() * n, rng.uniform(6, 20), rng.normal(0, .7); [dr.line([a + i, b + j, a + i + l * np.cos(t), b + j + l * np.sin(t)], fill=int(rng.uniform(80, 230))) for i in (-n, 0, n) for j in (-n, 0, n)]
st = np.asarray(st) / 255.; c = L(hexc('#a8703f'), hexc('#c28e5c'), S(-1.6, 1.6, smear)[..., None]); c = L(c, hexc('#d9b47c'), (st * .45)[..., None]) * (1 - .55 * cr[..., None]) * (1 + .04 * tnoise(n, 60, 1, 10)[..., None])
save('mud.jpg', c); normal('mud_n.jpg', smear * .5 + tnoise(n, 30, 1.2, 12) * .22 + st * .7 - cr * 2.4, .9)
# thatch: layered straw, v runs down the slope
hz = np.zeros((n, n)); tone = np.zeros((n, n)); im = Image.new('F', (n, n), 0); it = Image.new('F', (n, n), 0); dr, dt = ImageDraw.Draw(im), ImageDraw.Draw(it)
for row in range(9):
    y0 = row * n / 8 - 20
    for k in range(900):
        a = rng.random() * n; l = rng.uniform(60, 100); y1 = y0 + rng.uniform(-12, 10); t = rng.normal(0, .07); lev = rng.uniform(.2, 1); tn = rng.uniform(.25, 1)
        for i in (-n, 0, n): dr.line([a + i, y1, a + i + l * t, y1 + l], fill=float(lev), width=2); dt.line([a + i, y1, a + i + l * t, y1 + l], fill=float(tn * (.8 + .2 * lev)), width=2)
hz, tone = np.asarray(im), np.asarray(it); step = (yy * 8 + 20 / 64.) % 1; c = L(hexc('#5d4a2e'), hexc('#c2a468'), np.clip(tone, 0, 1)[..., None]); c = L(c, hexc('#7d7461'), S(.2, 1.6, tnoise(n, 3, 1.8, 14))[..., None] * .5) * (.68 + .4 * step[..., None])
save('thatch.jpg', c); normal('thatch_n.jpg', hz + step * 1.2, 1.1)
# wood / bark / stone / plaster / weave
g = tnoise(n, 7, 1.5, 15, 1, 9); w = L(hexc('#4b3522'), hexc('#8a6742'), S(-1.8, 1.8, g)[..., None]); save('wood.jpg', w * (1 + .05 * tnoise(n, 80, 1, 16)[..., None])); normal('wood_n.jpg', g, .8)
g = tnoise(n, 5, 1.35, 17, 1, 4); ck = S(.03, 0, cracks(n, 60, 21)); w = L(hexc('#4d4236'), hexc('#8d8070'), S(-1.8, 1.6, g - 1.2 * ck)[..., None]); w = L(w, hexc('#7d8a5e'), (S(.6, 1.8, tnoise(n, 4, 1.8, 18)) * .45)[..., None]); save('bark.jpg', w); normal('bark_n.jpg', g - 1.6 * ck, 1.)
g = tnoise(n, 4, 1.4, 19); w = L(hexc('#6e675c'), hexc('#a39a8a'), S(-1.8, 1.8, g)[..., None]); w = L(w, hexc('#4b4a44'), (S(.7, 1.6, tnoise(n, 6, 1.5, 20)) * .6)[..., None]); w = L(w, hexc('#b9b48c'), (S(1.1, 1.9, tnoise(n, 9, 1.4, 22)) * .6)[..., None]); save('stone.jpg', w * (1 + .06 * tnoise(n, 90, .8, 23)[..., None])); normal('stone_n.jpg', g + .25 * tnoise(n, 40, 1., 24), .8)
g = tnoise(n, 3, 1.5, 25); w = L(hexc('#d8cfba'), hexc('#f4eedf'), S(-1.5, 1, g)[..., None]); w = L(w, hexc('#8b8872'), (S(1.1, 2.4, tnoise(n, 3, 1.7, 26)) * .28)[..., None]); save('plaster.jpg', w)
u, v = xx * 24, yy * 24; chk = (np.floor(u) + np.floor(v)) % 2; f = np.where(chk > 0, np.abs(np.sin(np.pi * (u % 1))), np.abs(np.sin(np.pi * (v % 1)))); w = L(hexc('#8c6c3c'), hexc('#d6b878'), (f ** .5)[..., None]) * (1 + .06 * tnoise(n, 20, 1, 27)[..., None]); save('weave.jpg', w); 
# ---------------------------------------------------------------- leaves (alpha)
def leaf_img(w, h): return Image.new('RGBA', (w * 2, h * 2), (0, 0, 0, 0))
def bleed(im, size):
    """fill transparent pixels with nearby colour so mip-maps do not get dark rims"""
    im = im.resize(size, Image.LANCZOS); a = np.asarray(im).astype(float) / 255; from scipy.ndimage import distance_transform_edt as edt
    i = edt(a[..., 3] < .5, return_distances=False, return_indices=True); a[..., :3] = a[i[0], i[1], :3]; return Image.fromarray((a * 255).astype(np.uint8), 'RGBA')
def leaf(d, x, y, l, w, a, c, vein=True):
    t = np.linspace(0, 1, 9); wd = w * np.sin(np.pi * t ** .75) ; ca, sa = np.cos(a), np.sin(a); up = [(x + ca * l * k - sa * q, y + sa * l * k + ca * q) for k, q in zip(t, wd)]; lo = [(x + ca * l * k + sa * q, y + sa * l * k - ca * q) for k, q in zip(t, wd)]
    c2 = tuple(int(k * .82) for k in c); d.polygon(up + lo[::-1], fill=c + (255,)); d.polygon(lo + [(x, y)], fill=c2 + (255,))
    if vein: d.line([x, y, x + ca * l * .95, y + sa * l * .95], fill=tuple(min(255, int(k * 1.25)) for k in c) + (255,), width=2)
def cluster(name, cols, ll, ww, cnt, seed):
    r = np.random.default_rng(seed); im = leaf_img(256, 256); d = ImageDraw.Draw(im)
    for k in range(14):
        a = r.uniform(0, 6.28); R = r.uniform(60, 215); d.line([256, 256, 256 + np.cos(a) * R, 256 + np.sin(a) * R], fill=(80, 62, 40, 255), width=4)
    for k in range(cnt):
        R = 225 * np.sqrt(1 - k / cnt) * r.uniform(.75, 1.02); a = r.uniform(0, 6.28); c = np.array(cols[r.integers(len(cols))]) * r.uniform(.78, 1.18) * (.72 + .4 * k / cnt); leaf(d, 256 + np.cos(a) * R * .8, 256 + np.sin(a) * R * .8, r.uniform(.7, 1.1) * ll, ww * r.uniform(.8, 1.1), a + r.normal(0, .8), tuple(int(min(255, q)) for q in c))
    bleed(im, (256, 256)).save(f'{OUT}/{name}.png', optimize=True)
cluster('leaves', [(104, 128, 52), (88, 116, 48), (126, 142, 64)], 58, 13, 330, 1); cluster('leaves_nuga', [(70, 102, 44), (92, 122, 52), (58, 88, 40)], 74, 22, 240, 2)
im = leaf_img(128, 512); d = ImageDraw.Draw(im)                                       # coconut frond, base at the bottom
for k in range(92):
    t = k / 92; y = 1000 - t * 960; l = 122 * np.sin(np.pi * min(1, .16 + t * .86)) ** .6
    for s in (1, -1): c = np.array((112, 134, 56)) * rng.uniform(.8, 1.15); leaf(d, 128, y, l, 6.2, (-np.pi / 2 + s * (1.02 - .45 * t)), tuple(int(q) for q in c), False)
d.polygon([(122, 1024), (134, 1024), (129, 30), (127, 30)], fill=(168, 150, 84, 255)); bleed(im, (128, 512)).save(OUT + '/frond.png', optimize=True)
im = leaf_img(128, 512); d = ImageDraw.Draw(im); t = np.linspace(0, 1, 60); wd = 112 * np.sin(np.pi * t ** .8) ** .45; r = [(128 + w * rng.uniform(.93, 1), 1000 - 960 * k) for k, w in zip(t, wd)]; l = [(128 - w * rng.uniform(.93, 1), 1000 - 960 * k) for k, w in zip(t, wd)]; d.polygon(r + l[::-1], fill=(122, 158, 62, 255))
for k in range(120):
    y = 990 - k * 8; [d.line([128, y, 128 + s * 125, y - 42], fill=(104, 140, 52, 255) if k % 3 else (142, 176, 84, 255), width=2) for s in (1, -1)]
a = np.asarray(im).copy(); m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon(r + l[::-1], fill=255); md = ImageDraw.Draw(m); [md.polygon([(128 + s * 126, y), (128 + s * rng.uniform(40, 90), y - 14), (128 + s * 126, y - 9)], fill=0) for s in (1, -1) for y in rng.uniform(150, 850, 5)]; a[..., 3] = np.asarray(m); im = Image.fromarray(a); ImageDraw.Draw(im).line([128, 1023, 128, 44], fill=(190, 200, 120, 255), width=8); bleed(im, (128, 512)).save(OUT + '/banana.png', optimize=True)
def blades(name, cols, cnt, h0, h1, w, bend, grain=None):
    im = leaf_img(256, 256); d = ImageDraw.Draw(im)
    for k in range(cnt):
        x0 = rng.uniform(120, 392) ; h = rng.uniform(h0, h1) * 500; b = (x0 - 256) / 140 * bend * 80 + rng.normal(0, 26); c = np.array(cols[rng.integers(len(cols))]) * rng.uniform(.75, 1.15); t = np.linspace(0, 1, 9); cx = x0 + b * t ** 2; cy = 511 - h * (t - .12 * abs(b) / 100 * t ** 3); ww = w * (1 - t) ** .7
        d.polygon(list(zip(cx - ww, cy)) + list(zip(cx + ww, cy))[::-1], fill=tuple(int(min(255, q)) for q in c) + (255,))
        if grain and rng.random() < grain: [d.ellipse([gx_ - 4, cy[-1] + q * 9 - 5, gx_ + 5, cy[-1] + q * 9 + 5], fill=(206, 176, 84, 255)) for q in range(9) for gx_ in [cx[-1] + q * b * .06 + rng.normal(0, 4)]]
    bleed(im, (256, 256)).save(f'{OUT}/{name}.png', optimize=True)
blades('grass', [(142, 146, 70), (112, 128, 54), (176, 160, 92)], 70, .3, .95, 6, 1.1); blades('paddy', [(126, 156, 58), (106, 142, 52), (150, 168, 72)], 78, .55, .97, 5, .7, .5)
im = leaf_img(128, 128); d = ImageDraw.Draw(im); d.ellipse([12, 12, 244, 244], fill=(74, 104, 52, 255)); [d.line([128, 128, 128 + 114 * np.cos(a), 128 + 114 * np.sin(a)], fill=(104, 132, 70, 255), width=2) for a in np.linspace(.3, 6.2, 17)]; d.polygon([(128, 128), (256, 104), (256, 152)], fill=(0, 0, 0, 0)); bleed(im, (128, 128)).save(OUT + '/lilypad.png', optimize=True)
json.dump(layout, open(OUT + '/layout.json', 'w'), separators=(',', ':')); print({f: os.path.getsize(f'{OUT}/{f}') // 1024 for f in sorted(os.listdir(OUT))})
