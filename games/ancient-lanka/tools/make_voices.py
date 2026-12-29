#!/usr/bin/env python3
"""Turns the spoken lines into one mp3 per villager plus an index.

  python3 make_voices.py builtin ../assets/lines.json ../assets/voice      robot voice (espeak-ng), works offline
  python3 make_voices.py edge    ../assets/lines.json ../assets/voice      Microsoft neural voices, needs internet: pip install edge-tts
  python3 make_voices.py wav     ../assets/lines.json ../assets/voice DIR  your own recordings: DIR/<villager>/<key>.wav (keys are in script.csv)
  python3 make_voices.py script  ../assets/lines.json script.csv           recording script with every line and its file name
All ways need ffmpeg. Recorded files win over the neural voice when both exist: run edge with a DIR as the last argument."""
import sys, json, os, subprocess, tempfile, wave, csv, asyncio, array
mode, lines, out = sys.argv[1:4]; own = sys.argv[4] if len(sys.argv) > 4 else None; L = json.load(open(lines, encoding='utf-8'))
def key(i, si):
    h = 5381
    for c in f'{i}|{si}': h = ((h * 33) ^ ord(c)) & 0xffffffff
    d = '0123456789abcdefghijklmnopqrstuvwxyz'; s = ''
    while h: s = d[h % 36] + s; h //= 36
    return s or '0'
if mode == 'script':
    with open(out, 'w', newline='', encoding='utf-8-sig') as f: w = csv.writer(f); w.writerow(['villager', 'file', 'sinhala', 'english']); [w.writerow([i, f'{i}/{key(i, a)}.wav', a, b]) for i, a, b in sorted(L)]
    sys.exit()
FEMALE = {'shopkeeper', 'potter', 'flower', 'girl', 'loser'}
#            espeak variant, pitch, speed, warmth      neural pitch, rate
CAST = {'elder': ('m3', 28, 118, '-22Hz', '-18%'), 'shopkeeper': ('f2', 58, 152, '+12Hz', '+4%'), 'farmer': ('m1', 40, 142, '+4Hz', '+0%'), 'blacksmith': ('m7', 20, 138, '-26Hz', '-4%'), 'guard': ('m2', 34, 148, '-8Hz', '+4%'), 'potter': ('f4', 48, 140, '-6Hz', '-4%'), 'fisherman': ('m3', 38, 120, '-12Hz', '-14%'), 'carpenter': ('m4', 46, 150, '+10Hz', '+4%'), 'monk': ('m5', 34, 112, '-14Hz', '-20%'), 'girl': ('f3', 88, 158, '+60Hz', '+8%'), 'boy': ('f1', 76, 160, '+48Hz', '+10%'), 'trader': ('m6', 44, 156, '+6Hz', '+10%'), 'flower': ('f5', 68, 146, '+24Hz', '+0%'), 'foreman': ('m1', 24, 152, '-18Hz', '+6%'), 'scribe': ('m4', 40, 126, '+0Hz', '-10%'), 'minister': ('m2', 26, 118, '-16Hz', '-12%'), 'kala': ('m8', 42, 134, '-4Hz', '-4%'), 'captain': ('m7', 34, 144, '-12Hz', '+0%')}
RATE = 22050 if mode == 'builtin' else 24000
def ff(src, rate=RATE): return subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '1', '-ar', str(rate), '-f', 's16le', '-'], capture_output=True, check=True).stdout
def builtin():
    import espeakng_loader as E, ctypes as C
    e = C.CDLL(E.get_library_path()); e.espeak_Initialize.argtypes = [C.c_int, C.c_int, C.c_char_p, C.c_int]; assert e.espeak_Initialize(1, 0, E.get_data_path().encode(), 0) == RATE; buf = bytearray(); CB = C.CFUNCTYPE(C.c_int, C.POINTER(C.c_short), C.c_int, C.c_void_p)
    def cb(w, n, ev):
        if w and n: buf.extend(C.string_at(w, n * 2))
        return 0
    k = CB(cb); e.espeak_SetSynthCallback(k)
    def say(i, si):
        v, p, s = CAST.get(i, ('m1', 40, 140))[:3]; e.espeak_SetVoiceByName(f'si+{v}'.encode()); e.espeak_SetParameter(1, round(s * 1.12), 0); e.espeak_SetParameter(3, p, 0); e.espeak_SetParameter(4, 62, 0); buf.clear(); t = si.replace('…', ', ').replace('“', ' ').replace('”', ' ').encode() + b'\0'; e.espeak_Synth(t, len(t), 0, 1, 0, 1, None, None); e.espeak_Synchronize(); return bytes(buf)
    say.keep = k; return say
def edge():
    """fetches every line first (four at a time, with retries), then hands them out"""
    import edge_tts, edge_tts.communicate as ec
    if os.environ.get('SSL_CERT_FILE'): ec.SSL_CTX.load_verify_locations(os.environ['SSL_CERT_FILE'])
    cache = os.environ.get('VOICE_CACHE') or tempfile.mkdtemp(); os.makedirs(cache, exist_ok=True); path = lambda i, si: f'{cache}/{i}_{key(i, si)}.mp3'
    async def one(gate, i, si):
        f = path(i, si); p, r = CAST.get(i, (0, 0, 0, '+0Hz', '+0%'))[3:]; v = 'si-LK-ThiliniNeural' if i in FEMALE or i == 'boy' else 'si-LK-SameeraNeural'
        if os.path.exists(f) and os.path.getsize(f) > 900: return
        async with gate:
            for n in range(6):
                try: await edge_tts.Communicate(si.replace('…', ', ').strip(' ,'), v, pitch=p, rate=r).save(f + '.part'); os.replace(f + '.part', f); return
                except Exception as e:
                    if n == 5: raise RuntimeError(f'{i}: {si}: {e}')
                    await asyncio.sleep(1.5 * 2 ** n)
    async def run(): gate = asyncio.Semaphore(4); await asyncio.gather(*[one(gate, i, si) for i, si, _ in L if not (own and os.path.exists(f'{own}/{i}/{key(i, si)}.wav'))])
    asyncio.run(run()); return lambda i, si: ff(path(i, si))
def none(i, si): return b''
say = {'builtin': builtin, 'edge': edge}.get(mode, lambda: none)(); os.makedirs(out, exist_ok=True); idx = {}; WARM = 'highpass=f=90,lowpass=f=6800,equalizer=f=280:t=q:w=1:g=4,equalizer=f=3200:t=q:w=1.2:g=-4,aecho=0.9:0.5:22|37:0.10|0.06,' if mode == 'builtin' else ''
for i in sorted({x[0] for x in L}):
    pcm = bytearray(); pos = {}
    for _, si, _ in [x for x in L if x[0] == i]:
        k = key(i, si); f = own and f'{own}/{i}/{k}.wav'; a = ff(f) if f and os.path.exists(f) else say(i, si)
        if not a: continue
        s = array.array('h', a[:len(a) // 2 * 2]); n0 = next((j for j, x in enumerate(s) if abs(x) > 260), 0); n1 = len(s) - next((j for j, x in enumerate(reversed(s)) if abs(x) > 260), 0); a = s[max(0, n0 - 300):n1 + 1200].tobytes(); pos[k] = [round(len(pcm) / 2 / RATE, 3), round(len(a) / 2 / RATE, 3)]; pcm += a + b'\0' * int(RATE * .12) * 2
    if not pos: continue
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        w = wave.open(t.name, 'wb'); w.setparams((1, 2, RATE, 0, 'NONE', '')); w.writeframes(pcm); w.close(); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t.name, '-af', WARM + 'loudnorm=I=-17:TP=-2', '-ar', str(RATE), '-ac', '1', '-b:a', '24k' if mode == 'builtin' else '48k', '-write_xing', '1', f'{out}/{i}.mp3'], check=True)
    idx[i] = pos; print(i, len(pos), 'lines', os.path.getsize(f'{out}/{i}.mp3') // 1024, 'KB', flush=True)
json.dump(dict(kind=mode, v=idx), open(out + '/index.json', 'w'), separators=(',', ':'))
