#!/usr/bin/env python3
"""Bakes the map of the city district: layout, heights, painted ground.   python3 build_city.py <out dir>"""
from worldlib import *
os.makedirs(OUT, exist_ok=True)
C = dict(kind='city', size=SIZE, water=-.35, spawn=[0, 114, 3.14159], stupa=dict(x=0, z=-80, r=32, half=46), pond=dict(x=-78, z=-8, w=34, d=20), bodhi=dict(x=80, z=-14), court=dict(x=-74, z=62, w=46, d=42, r=1.57), kiln=dict(x=88, z=74), gate=dict(x=0, z=122), bricks=dict(x=52, z=8),
  stalls=[dict(x=s * 12.5, z=zz, r=-s * 1.57) for zz in (88, 74, 60, 46) for s in (1, -1)],
  houses=[dict(x=32, z=92, w=8, d=5.6, r=-3.14), dict(x=48, z=92, w=7.4, d=5.4, r=-3.14), dict(x=33, z=58, w=8, d=5.8, r=0), dict(x=50, z=57, w=7.6, d=5.6, r=0), dict(x=-31, z=94, w=8, d=5.6, r=-3.14), dict(x=-32, z=16, w=7.8, d=5.6, r=0), dict(x=34, z=16, w=7.6, d=5.6, r=0), dict(x=68, z=92, w=7, d=5.2, r=-3.14), dict(x=98, z=22, w=6.4, d=5, r=-1.57), dict(x=-50, z=17, w=7.2, d=5.4, r=0)],
  paths=[(0, 120, 0, -30), (-84, 30, 96, 30), (0, 75, 86, 76), (0, 104, -34, 104), (0, 102, 70, 102), (-46, 62, 0, 62), (32, 66, 32, 76), (50, 66, 50, 76), (-52, -28, 56, -28), (-54, -28, -54, -128), (56, -28, 56, -128), (56, -20, 66, -14), (78, 12, 78, 30), (-78, 8, -78, 30), (52, 30, 52, 14), (92, 30, 92, 24), (90, 30, 90, 62), (0, 30, 0, 28)])
big, mid = noises(31)
edge = np.maximum(np.abs(x) - 108, np.abs(z + 8) - 126); far = S(0, 40, edge)
h = .55 + .12 * big + .04 * mid + far * (3 + 2 * big); inside = S(8, 0, np.maximum(np.abs(x) - 100, np.abs(z + 4) - 122)); h = L(h, .5, inside * .85)
p = C['pond']; d = np.maximum(np.abs(x - p['x']) - p['w'] / 2, np.abs(z - p['z']) - p['d'] / 2); h = L(-2.3, h, S(-.6, .6, d)); pack(C, h)
hh = samp(h); grass = L(hexc('#76803c'), hexc('#938f4a'), S(-1.2, 1.4, n1)[..., None]); grass = L(grass, hexc('#566b2c'), (S(.2, 1.6, n2) * .6)[..., None]); litter = L(hexc('#5c4a2c'), hexc('#46411f'), S(-1, 1, n2)[..., None])
sand = L(hexc('#c4a474'), hexc('#ad8656'), S(-1, 1.3, n2)[..., None]); earth = L(hexc('#a9744a'), hexc('#8d5c38'), S(-1, 1.3, n2)[..., None]); e = np.maximum(np.abs(px) - 102, np.abs(pz + 6) - 124); col = L(grass, litter, S(-4, 10, e + 4 * n1)[..., None])
def lay(m, c):
    global col; col = L(col, c, np.clip(m, 0, 1)[..., None])
for q in C['houses']: lay(S(7.5, 4.4, np.hypot(wx - q['x'], wz - q['z']) + .6 * n2), earth)
lay(S(16, 9, np.hypot(wx - C['kiln']['x'], wz - C['kiln']['z']) + 2 * n2), L(hexc('#9a5a38'), hexc('#6a4430'), S(-1, 1, n2)[..., None])); lay(S(10, 6, np.hypot(wx - C['bricks']['x'], wz - C['bricks']['z']) + n2), hexc('#a2603c'))
for i, q in enumerate(C['paths']): lay(S((5.6 if i == 0 else 3.6 if i in (1, 8, 9, 10) else 2.2), (4.2 if i == 0 else 2.4 if i in (1, 8, 9, 10) else 1.2), seg(*q) + .5 * n2), sand)
lay(S(17, 13, np.maximum(np.abs(wx), np.abs(wz - 67) - 26)) * .9, sand); s = C['stupa']; lay(S(12, 2, np.maximum(np.abs(px - s['x']), np.abs(pz - s['z'])) - s['half'] + 2 * n2) * .85, L(hexc('#b98a5c'), hexc('#a56a44'), S(-.6, 1.4, n2)[..., None]))
b = C['bodhi']; lay(S(17, 14, np.maximum(np.abs(px - b['x']), np.abs(pz - b['z'])) + .5 * n2), L(hexc('#d9c9a4'), hexc('#c9b488'), S(-1, 1, n2)[..., None])); k = C['court']; lay(S(26, 23, np.maximum(np.abs(px - k['x']), np.abs(pz - k['z']) + 2) + .3 * n2), L(hexc('#cdb88e'), hexc('#bda172'), S(-1, 1, n2)[..., None]))
col *= (1 + .05 * n3 + .05 * n2)[..., None]; save('city_ground.jpg', col, 84); json.dump(C, open(OUT + '/city.json', 'w'), separators=(',', ':')); print('city ok')
