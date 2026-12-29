"""Shared helpers for the map builders."""
import sys, os, json, base64
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'; rng = np.random.default_rng(11)
SIZE = 300; N = 301; TEX = 2048                                                    # metres, height samples, painted pixels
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

Y, X = np.mgrid[0:N, 0:N].astype(float); x = X - SIZE / 2; z = Y - SIZE / 2
def noises(seed):
    r = np.random.default_rng(seed); a = gaussian_filter(r.normal(size=(N, N)), 14, mode='reflect'); b = gaussian_filter(r.normal(size=(N, N)), 4); return a / a.std(), b / b.std()
def pack(layout, H):
    q = np.round((H + 4) / 20 * 65535).astype('<u2'); layout['heights'] = dict(n=N, lo=-4, range=20, data=base64.b64encode(q.tobytes()).decode())
yy, xx = np.mgrid[0:TEX, 0:TEX]; px = (xx + .5) / TEX * SIZE - SIZE / 2; pz = (yy + .5) / TEX * SIZE - SIZE / 2
samp = lambda a: map_coordinates(a, [(pz + SIZE / 2), (px + SIZE / 2)], order=1, mode='nearest')
n1, n2, n3 = tnoise(TEX, 4, 1.6, 1), tnoise(TEX, 30, 1.4, 2), tnoise(TEX, 160, 1.1, 3)
wx = px + .5 * n2; wz = pz + .5 * np.roll(n2, 300, 0)
def seg(ax, az, bx, bz): t = np.clip(((wx - ax) * (bx - ax) + (wz - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1); return np.hypot(wx - ax - t * (bx - ax), wz - az - t * (bz - az))
