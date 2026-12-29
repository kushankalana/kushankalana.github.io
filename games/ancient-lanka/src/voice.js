// Spoken Sinhala. Order of choice: recorded or neural voice pack, then the phone's own Sinhala voice, then the built-in robot voice.
export const key = (id, si) => { let h = 5381; for (const c of id + '|' + si) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
const PITCH = { shopkeeper: 1.25, potter: 1.15, flower: 1.35, girl: 1.7, boy: 1.6, elder: .75, monk: .85, blacksmith: .7, foreman: .75, guard: .85, minister: .8, kala: .95, loser: 1.25 };
export class Voice {
  constructor(sound) { this.sound = sound; this.on = true; this.buf = {}; this.src = null; this.index = null; this.ready = fetch('assets/voice/index.json').then(r => r.ok ? r.json() : null).then(j => this.index = j).catch(() => null); if (window.speechSynthesis) { const f = () => this.dev = speechSynthesis.getVoices().find(v => /^si\b/i.test(v.lang)); f(); speechSynthesis.addEventListener?.('voiceschanged', f); } }
  get kind() { return this.index && this.index.kind !== 'builtin' ? 'pack' : this.dev ? 'device' : this.index ? 'builtin' : 'none'; }
  async load(id) { const c = this.sound.ctx; if (!c || !this.index?.v[id]) return null; return this.buf[id] ||= fetch(`assets/voice/${id}.mp3`).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).catch(() => null); }
  stop() { this.tok = (this.tok || 0) + 1; try { this.src?.stop(); } catch { /* already ended */ } this.src = null; if (this.said) { speechSynthesis.cancel(); this.said = false; } this.busy = false; }
  /** speak one line; returns true when a voice was found for it */
  async say(id, si) {
    this.stop(); if (!this.on || !this.sound.on) return false; const tok = this.tok; await this.ready; const e = this.index?.v[id]?.[key(id, si)], dev = () => { const u = new SpeechSynthesisUtterance(si); u.voice = this.dev; u.lang = this.dev.lang; u.pitch = PITCH[id] || 1; u.rate = .95; u.onend = u.onerror = () => { if (tok === this.tok) this.busy = false; }; this.said = this.busy = true; speechSynthesis.speak(u); return true; };
    if (this.dev && (!e || this.index.kind === 'builtin')) return dev(); if (!e) return false; const b = await this.load(id), c = this.sound.ctx; if (!b || !c || tok !== this.tok) return false;
    const s = this.src = c.createBufferSource(), g = c.createGain(); g.gain.value = 1.5; s.buffer = b; s.connect(g).connect(this.sound.out); this.busy = true; s.onended = () => { if (tok === this.tok) this.busy = false; }; s.start(0, e[0], e[1]); return true;
  }
}
