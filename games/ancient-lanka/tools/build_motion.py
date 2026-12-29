#!/usr/bin/env python3
"""Retargets CMU motion-capture (BVH) onto the villagers' skeleton.  python3 build_motion.py <bvh dir> <people dir> <out.json>"""
import sys, json, base64
import numpy as np
from scipy.spatial.transform import Rotation as R, Slerp
BVH, PEOPLE, OUT = sys.argv[1:4]
B = json.load(open(PEOPLE + '/player.json'))['bones']; names = [b['n'] for b in B]; par = [b['p'] for b in B]; head = np.array([b['h'] for b in B])
def load(f):
    J, st, cur = [], [], None; L = open(f'{BVH}/{f}.bvh').read().split('\n'); i = 0
    while not L[i].strip().startswith('MOTION'):
        p = L[i].split(); i += 1
        if not p: continue
        if p[0] in ('ROOT', 'JOINT'): J.append(dict(n=p[1], p=st[-1] if st else -1)); cur = len(J) - 1
        elif p[0] == 'End': cur = None
        elif p[0] == '{': st.append(cur)
        elif p[0] == '}': st.pop()
        elif p[0] == 'OFFSET' and st[-1] is not None: J[st[-1]]['o'] = np.array(p[1:4], float)
        elif p[0] == 'CHANNELS': J[st[-1]]['c'] = p[2:]
    n = int(L[i + 1].split()[1]); D = np.array([x.split() for x in L[i + 3:i + 3 + n]], float); return J, D
def glob(J, D):
    k = 0; G = {}; pos = None; bn = {}
    for j in J:
        ch = j['c']; r = None
        if len(ch) == 6: pos = D[:, k:k + 3]; k += 3; ch = ch[3:]
        r = R.from_euler(''.join(c[0] for c in ch), D[:, k:k + 3], degrees=True); k += 3     # capitals = intrinsic
        j['g'] = r if j['p'] < 0 else J[j['p']]['g'] * r; G[j['n']] = j['g']
    rest = {}
    for j in J: rest[j['n']] = j['o'] + (rest[J[j['p']]['n']] if j['p'] >= 0 else 0)
    return G, pos, rest
def between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); s = np.linalg.norm(v); return R.from_rotvec(v / (s + 1e-12) * np.arctan2(s, a @ b))
CH = {}
for s in ('Left', 'Right'): CH.update({s + 'Arm': s + 'ForeArm', s + 'ForeArm': s + 'Hand', s + 'UpLeg': s + 'Leg', s + 'Leg': s + 'Foot', s + 'Hand': s + 'FingerBase'})
hb = dict(zip(names, head))
def retarget(f, a, b, step=6):
    J, D = load(f); D = D[1:][a:b:step] if b else D[1:][a::step]; G, pos, rest = glob(J, D); Q = np.zeros((len(D), len(names), 4)); GG = []
    for i, n in enumerate(names):
        al = R.identity()
        if n in CH: 
            c = CH[n] if not n.endswith('Hand') else None
            if c: al = between(hb[c] - hb[n], rest[c] - rest[n])
            else: al = GA[par[i]]                                                      # hand follows the forearm's correction
        else: al = R.identity() if not any(x in n for x in ('Finger', 'Thumb')) else GA[par[i]]
        n2 = n if n in G else {'Finger1': 'Index1'}.get(n[-7:], '') and n.replace('Finger1', 'Index1')
        GA[i] = al; g = G[n2] * al if n2 in G else GG[par[i]]; GG.append(g)
        Q[:, i] = (g if par[i] < 0 else GG[par[i]].inv() * g).as_quat()
    legs = rest['LeftUpLeg'][1] - rest['LeftFoot'][1]; mh = hb['LeftUpLeg'][1] - hb['LeftFoot'][1]
    p = pos / legs * mh; fy = np.linalg.norm(rest['LeftFoot'] - rest['LeftLeg'])
    return Q, p, GG
GA = {}
def cont(Q):
    for i in range(1, len(Q)):
        s = np.sign((Q[i] * Q[i - 1]).sum(-1)); s[s == 0] = 1; Q[i] *= s[:, None]
    return Q
KEY = [names.index(n) for n in ('Hips', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'Spine')]
def loop(Q, p, lo, hi, move, fade):
    """best pair of matching poses, then cross-fade the tail into the head"""
    best = (9e9,); F = Q[:, KEY]
    for i in range(fade, len(Q) - lo - 1):
        for j in range(i + lo, min(i + hi, len(Q) - 1)):
            d = sum((1 - np.abs((F[i + o] * F[j + o]).sum(-1))).sum() for o in (-1, 0, 1)) + abs(p[i, 1] - p[j, 1]) * 2 + (0 if move else 3 * np.linalg.norm(p[i, [0, 2]] - p[j, [0, 2]]))
            if d < best[0]: best = (d, i, j)
    d, i, j = best; n = j - i; q = Q[i:j].copy(); P = p[i:j].copy(); vel = (p[j] - p[i]) / n; vel[1] = 0
    for k in range(fade):                                                            # frames just before i replace the last ones
        w = (k + 1) / (fade + 1); t = n - fade + k; src = i - fade + k
        s = np.sign((q[t] * Q[src]).sum(-1))[:, None]; q[t] = q[t] * (1 - w) + s * Q[src] * w; P[t] = P[t] * (1 - w) + (p[src] + vel * n) * w
    q /= np.linalg.norm(q, axis=-1, keepdims=True)
    if move: P = P - np.arange(n)[:, None] * vel
    return q, P, np.linalg.norm(vel), d
def yawfix(q, P, yaw):
    r = R.from_euler('Y', -yaw); q = q.copy(); q[:, 0] = (r * R.from_quat(q[:, 0])).as_quat(); return q, r.apply(P)
OUTD = {}
def feet(q, P):
    """lowest ankle/toe per frame with this body, so soles can be planted"""
    G, X = [], []
    for i in range(len(names)):
        r = R.from_quat(q[:, i]); g = r if par[i] < 0 else G[par[i]] * r; G.append(g); X.append(P if par[i] < 0 else X[par[i]] + G[par[i]].apply(head[i] - head[par[i]]))
    r0 = lambda n: head[names.index(n)][1]
    return np.min([X[names.index(n)][:, 1] - r0(n) for n in ('LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase')], axis=0), X
def calm(files, sec, step=6):
    """quietest stretch of standing with the hands hanging at the sides"""
    best = (9e9,); L = int(sec * 120 / step)
    for f in files:
        Q, p, GG = retarget(f, 60, None, step); z = R.from_quat(Q[:, 0]); c, X = feet(cont(Q), p); hp = X[0]
        inv = z.inv(); loc = lambda n: inv.apply(X[names.index(n)] - hp); lh, rh, lf, rf = (loc(n) for n in ('LeftHand', 'RightHand', 'LeftFoot', 'RightFoot'))
        cost = np.zeros(len(Q))
        for h, s in ((lh, 1), (rh, -1)): cost += np.clip(.0 - h[:, 2], 0, 1) * 8 + np.abs(h[:, 1] + .05) * 3 + np.clip(.16 - s * h[:, 0], 0, 1) * 10
        cost += np.abs((lf - rf)[:, 2]) * 5 + np.clip((lf - rf)[:, 0] - .28, 0, 1) * 6 + np.abs(R.from_quat(Q[:, names.index('Head')]).as_rotvec()).sum(1) * .3
        mv = np.r_[0, np.linalg.norm(np.diff(X[names.index('LeftFoot')], axis=0), axis=1) + np.linalg.norm(np.diff(X[names.index('RightFoot')], axis=0), axis=1) + .5 * np.linalg.norm(np.diff(hp, axis=0), axis=1)] * 25
        k = np.convolve(cost + mv, np.ones(L) / L, 'valid')
        if len(k) and k.min() < best[0]: best = (k.min(), f, 60 + k.argmin() * step, 60 + (k.argmin() + L) * step)
    print('calm', best); return best
def add(name, f, a, b, lo=None, hi=None, move=False, step=6, fade=4, once=False, plant='frame'):
    Q, p, GG = retarget(f, a, b, step); Q = cont(Q); fwd = None; sp = 0; d = 0
    if once: q, P = Q, p
    else: q, P, sp, d = loop(Q, p, lo, hi, move, fade)
    if move: v = p[-1] - p[0]; yaw = np.arctan2(v[0], v[2])
    else: z = R.from_quat(q[:, 0]).apply([0, 0, 1]).mean(0); yaw = np.arctan2(z[0], z[2])
    if once: v = p[-1] - p[0]; yaw = np.arctan2(v[0], v[2])
    q, P = yawfix(q, P, yaw); c = P.mean(0); P[:, 0] -= c[0]; P[:, 2] -= c[2]
    if once: P[:, [0, 2]] = 0
    m, X = feet(q, P)
    P[:, 1] -= m if plant == 'frame' else np.percentile(m, 8 if plant == 'low' else 3)
    if plant == 'frame': P[:, 1] = P[:, 1]
    OUTD[name] = dict(n=len(q), fps=120 / step, speed=round(float(sp * 120 / step), 3), q=base64.b64encode(np.round(q * 32767).astype('<i2').tobytes()).decode(), p=np.round(P / hb['Hips'][1], 4).ravel().tolist())
    print(name, f, 'frames', len(q), 'sec %.2f' % (len(q) * step / 120), 'speed %.2f' % (sp * 120 / step), 'match %.3f' % d, 'hipY', P[:, 1].min().round(2), P[:, 1].max().round(2))
if __name__ == '__main__':
    add('walk', '07_01', 0, None, 22, 40, True, 5, 3)
    add('run', '09_01', 0, None, 14, 30, True, 4, 2, plant='low')
    add('jump', '16_05', 0, None, once=True, plant='low', step=6)
    d, f, a, b = calm(['40_10', '40_11', '18_08', '19_08', '62_10', '62_07', '13_23', '14_16', '13_04', '26_01'], 7)
    add('idle', f, a, b, 90, 125, step=6, fade=10)
    d, f, a, b = calm([x for x in ['40_10', '40_11', '18_08', '19_08', '14_16'] if x != f], 7)
    add('idle2', f, a, b, 90, 125, step=6, fade=10)
    add('talk', '18_08', 100, 2000, 110, 220, step=6, fade=10)
    add('talk2', '19_08', 100, 2000, 110, 220, step=6, fade=10)
    add('hammer', '62_10', 200, 1800, 50, 150, step=6, fade=6)
    add('rake', '13_23', 400, 3400, 70, 180, step=6, fade=8)
    add('sit', '13_05', 600, 3400, 120, 240, step=6, fade=10)
    json.dump(dict(bones=names, clips=OUTD), open(OUT, 'w'), separators=(',', ':'))
