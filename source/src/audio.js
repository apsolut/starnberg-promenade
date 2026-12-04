import { P } from "./config.js";
import { audioData } from "./assets.js";
// Embedded generated samples decoded on first gesture, synth fallback for every id
export class Audio {
  constructor() { this.ctx = null; this.buf = {}; this.muted = false; this.last = {}; this.music = null; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    this.sfx = this.ctx.createGain(); this.mus = this.ctx.createGain(); this.sfx.connect(this.ctx.destination); this.mus.connect(this.ctx.destination); this.volumes();
    const A = audioData();
    for (const id in A) { try { const s = atob(A[id]); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
      this.ctx.decodeAudioData(u.buffer, (b) => { this.buf[id] = b; if (id === "music") this.startMusic(); }, () => {}); } catch (e) {} }
  }
  volumes() { if (!this.ctx) return; this.sfx.gain.value = this.muted ? 0 : P("sfxVolume") * 2.2; this.mus.gain.value = this.muted ? 0 : P("musicVolume"); }
  setMuted(m) { this.muted = m; this.volumes(); }
  suspend() { if (this.ctx && this.ctx.state === "running") this.ctx.suspend(); }
  resume() { if (this.ctx && this.ctx.state === "suspended" && !this.muted) this.ctx.resume(); }
  startMusic() { if (this.music || !this.buf.music) return; const s = this.ctx.createBufferSource(); s.buffer = this.buf.music; s.loop = true; s.connect(this.mus); s.start(); this.music = s; }
  play(id) {
    if (!this.ctx || this.ctx.state !== "running") return; const now = this.ctx.currentTime;
    const gap = { shoot: 0.07, hit: 0.05, zdeath: 0.08, groan: 0.25, trumpet: 0.3 }[id] || 0; if (gap && this.last[id] && now - this.last[id] < gap) return; this.last[id] = now;
    const b = this.buf[id];
    if (b) { const s = this.ctx.createBufferSource(); s.buffer = b; const g = this.ctx.createGain(); g.gain.value = { hit: 0.35, groan: 0.5, zdeath: 0.6 }[id] || 0.8; s.playbackRate.value = 0.94 + Math.random() * 0.12; s.connect(g); g.connect(this.sfx); s.start(); return; }
    this.synth(id, now + 0.005);
  }
  tone(t, d, f0, f1, type, g) { const c = this.ctx, o = c.createOscillator(), gn = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(g, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(gn); gn.connect(this.sfx); o.start(t); o.stop(t + d + 0.02); }
  synth(id, t) {
    switch (id) {
      case "shoot": this.tone(t, 0.09, 700, 260, "triangle", 0.12); this.tone(t, 0.05, 1600, 900, "sine", 0.05); break;
      case "card": [660, 880, 1320].forEach((f, i) => this.tone(t + i * 0.05, 0.16, f, f, "triangle", 0.12)); break;
      case "click": this.tone(t, 0.04, 900, 500, "square", 0.05); break;
      case "lose": [392, 330, 262, 196].forEach((f, i) => this.tone(t + i * 0.16, 0.3, f, f * 0.97, "sawtooth", 0.07)); break;
      case "hit": this.tone(t, 0.05, 300, 120, "square", 0.05); break;
      case "levelup": [523, 659, 784, 1046].forEach((f, i) => this.tone(t + i * 0.07, 0.25, f, f, "triangle", 0.14)); break;
      case "blast": this.tone(t, 0.5, 140, 35, "sine", 0.6); break;
      case "win": [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(t + i * 0.1, 0.35, f, f, "triangle", 0.16)); break;
      default: this.tone(t, 0.2, 200, 90, "sawtooth", 0.08);
    }
  }
}
