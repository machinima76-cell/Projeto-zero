/**
 * PROJETO ZERO — audio/dsp.js
 * Sintese de audio em JS puro: buffers, osciladores, ruido, filtros, envelopes,
 * reverberacao e escrita/leitura de WAV. Sem dependencias externas e sem samples
 * comerciais: toda a trilha e os efeitos sao gerados por codigo (livres de direitos).
 */

export const SR = 44100;

/** Buffer estereo. */
export class AudioBuffer {
  constructor(duration, sr = SR, channels = 2) {
    this.sr = sr;
    this.duration = duration;
    this.length = Math.ceil(duration * sr);
    this.channels = channels;
    this.data = Array.from({ length: channels }, () => new Float32Array(this.length));
  }
  get L() { return this.data[0]; }
  get R() { return this.data[1] || this.data[0]; }
}

export const buffer = (duration, sr = SR, ch = 2) => new AudioBuffer(duration, sr, ch);

/** Mistura `src` dentro de `dst` no instante `at` (segundos) com ganho e pan. */
export function mixInto(dst, src, at, gain = 1, pan = 0) {
  const start = Math.round(at * dst.sr);
  if (start >= dst.length) return;
  const n = Math.min(src.length, dst.length - start);
  const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);
  const L = dst.data[0];
  const R = dst.data[1] || dst.data[0];
  const sl = src.data[0];
  const srch = src.data[1] || src.data[0];
  for (let i = 0; i < n; i++) {
    const j = start + i;
    if (j < 0) continue;
    L[j] += sl[i] * gl;
    R[j] += (srch[i] || sl[i]) * gr;
  }
}

/** Envelope ADSR aplicado in-place. */
export function adsr(buf, { a = 0.01, d = 0.1, s = 0.7, r = 0.3 } = {}) {
  const n = buf.length;
  const sr = buf.sr;
  const na = Math.floor(a * sr);
  const nd = Math.floor(d * sr);
  const nr = Math.floor(r * sr);
  const ns = Math.max(0, n - na - nd - nr);
  for (let c = 0; c < buf.data.length; c++) {
    const dch = buf.data[c];
    for (let i = 0; i < n; i++) {
      let g = 0;
      if (i < na) g = i / Math.max(1, na);
      else if (i < na + nd) g = 1 + ((s - 1) * (i - na)) / Math.max(1, nd);
      else if (i < na + nd + ns) g = s;
      else g = s * (1 - (i - na - nd - ns) / Math.max(1, nr));
      dch[i] *= Math.max(0, g);
    }
  }
  return buf;
}

/** Envelope exponencial simples (ataque + decaimento). */
export function percEnv(buf, attack = 0.005, decay = 0.4, curve = 3) {
  const sr = buf.sr;
  const na = Math.max(1, Math.floor(attack * sr));
  for (const ch of buf.data) {
    for (let i = 0; i < ch.length; i++) {
      const t = i / sr;
      const atk = i < na ? i / na : 1;
      ch[i] *= atk * Math.pow(Math.max(0, 1 - Math.max(0, t - attack) / decay), curve);
    }
  }
  return buf;
}

/** Oscilador com forma de onda e varredura de frequencia. */
export function tone({ freq = 440, freqEnd = null, dur = 1, type = 'sine', sr = SR, detune = 0, glide = 'exp' }) {
  const buf = new AudioBuffer(dur, sr, 2);
  let phase = 0;
  const n = buf.length;
  for (let i = 0; i < n; i++) {
    const p = i / n;
    const f = freqEnd === null ? freq : glide === 'exp' ? freq * Math.pow(freqEnd / freq, p) : freq + (freqEnd - freq) * p;
    phase += (2 * Math.PI * f) / sr;
    let v = 0;
    const ph = phase + detune;
    if (type === 'sine' || type === 'sin') v = Math.sin(ph);
    else if (type === 'tri' || type === 'triangle') v = (2 / Math.PI) * Math.asin(Math.sin(ph));
    else if (type === 'saw' || type === 'sawtooth') v = 2 * ((ph / (2 * Math.PI)) % 1) - 1;
    else if (type === 'square') v = Math.sin(ph) >= 0 ? 1 : -1;
    else if (type === 'pulse') v = (ph % (2 * Math.PI)) < Math.PI * 0.35 ? 1 : -1;
    buf.data[0][i] = v;
    buf.data[1][i] = v;
  }
  return buf;
}

/** Ruido com semente (branco / rosa). */
export function noise({ dur = 1, sr = SR, seed = 1, color = 'white' } = {}) {
  const buf = new AudioBuffer(dur, sr, 2);
  let s = seed >>> 0;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 4294967296) * 2 - 1;
  };
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < buf.length; i++) {
    let v = rnd();
    if (color === 'pink') {
      b0 = 0.99765 * b0 + v * 0.099046;
      b1 = 0.963 * b1 + v * 0.2965164;
      b2 = 0.57 * b2 + v * 1.0526913;
      v = (b0 + b1 + b2 + v * 0.1848) * 0.18;
    }
    buf.data[0][i] = v;
    buf.data[1][i] = rnd();
  }
  return buf;
}

/** Biquad direto (RBJ). mode: lowpass | highpass | bandpass | peaking. */
export function filter(buf, { type = 'lowpass', freq = 1000, q = 0.707, gainDb = 0 } = {}) {
  const sr = buf.sr;
  const w0 = (2 * Math.PI * freq) / sr;
  const cos = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * q);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'lowpass') { b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = (1 - cos) / 2; a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha; }
  else if (type === 'highpass') { b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = (1 + cos) / 2; a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha; }
  else if (type === 'bandpass') { b0 = alpha; b1 = 0; b2 = -alpha; a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha; }
  else { const A = Math.pow(10, gainDb / 40); b0 = 1 + alpha * A; b1 = -2 * cos; b2 = 1 - alpha * A; a0 = 1 + alpha / A; a1 = -2 * cos; a2 = 1 - alpha / A; }
  const nb0 = b0 / a0, nb1 = b1 / a0, nb2 = b2 / a0, na1 = a1 / a0, na2 = a2 / a0;
  for (const ch of buf.data) {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < ch.length; i++) {
      const x = ch[i];
      const y = nb0 * x + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2;
      x2 = x1; x1 = x; y2 = y1; y1 = y;
      ch[i] = y;
    }
  }
  return buf;
}

/** Varredura de filtro no tempo (para whooshes). */
export function filterSweep(buf, { type = 'lowpass', f0 = 300, f1 = 4000, q = 1.2, steps = 24 } = {}) {
  // aplica em blocos com filtros diferentes (aproximacao barata e estavel)
  const block = Math.floor(buf.length / steps);
  const out = new AudioBuffer(buf.duration, buf.sr, buf.data.length);
  for (let s = 0; s < steps; s++) {
    const start = s * block;
    const end = Math.min(buf.length, start + block);
    if (end <= start) break;
    const seg = new AudioBuffer((end - start) / buf.sr, buf.sr, buf.data.length);
    for (let c = 0; c < buf.data.length; c++) seg.data[c].set(buf.data[c].subarray(start, end));
    const f = f0 * Math.pow(f1 / f0, s / (steps - 1));
    filter(seg, { type, freq: f, q });
    for (let c = 0; c < buf.data.length; c++) out.data[c].set(seg.data[c].subarray(0, end - start), start);
  }
  return out;
}

/** Reverberacao Schroeder simples (combs + allpass). */
export function reverb(buf, { mix = 0.3, decay = 0.5, size = 0.7 } = {}) {
  const sr = buf.sr;
  const combs = [0.0297, 0.0371, 0.0411, 0.0437].map((d) => Math.floor(d * (0.6 + size) * sr));
  const allpass = [0.005, 0.0017].map((d) => Math.floor(d * sr));
  const out = new AudioBuffer(buf.duration, sr, buf.data.length);
  for (let c = 0; c < buf.data.length; c++) {
    const src = buf.data[c];
    const dst = out.data[c];
    const acc = new Float32Array(src.length);
    for (const d of combs) {
      const line = new Float32Array(d);
      let idx = 0;
      for (let i = 0; i < src.length; i++) {
        const y = line[idx];
        acc[i] += y * 0.25;
        line[idx] = src[i] + y * decay;
        idx = (idx + 1) % d;
      }
    }
    for (const d of allpass) {
      const line = new Float32Array(d);
      let idx = 0;
      for (let i = 0; i < src.length; i++) {
        const bufv = line[idx];
        const y = -acc[i] + bufv;
        line[idx] = acc[i] + bufv * 0.5;
        acc[i] = y;
        idx = (idx + 1) % d;
      }
    }
    for (let i = 0; i < src.length; i++) dst[i] = src[i] * (1 - mix) + acc[i] * mix;
  }
  return out;
}

/** Delay com realimentacao. */
export function delay(buf, { time = 0.25, feedback = 0.35, mix = 0.3 } = {}) {
  const sr = buf.sr;
  const d = Math.floor(time * sr);
  const out = new AudioBuffer(buf.duration, sr, buf.data.length);
  for (let c = 0; c < buf.data.length; c++) {
    const src = buf.data[c];
    const dst = out.data[c];
    dst.set(src);
    for (let i = d; i < src.length; i++) {
      dst[i] += dst[i - d] * feedback;
    }
    for (let i = 0; i < src.length; i++) dst[i] = src[i] * (1 - mix) + dst[i] * mix;
  }
  return out;
}

/** Distorcao suave (saturacao). */
export function saturate(buf, drive = 2) {
  for (const ch of buf.data) {
    for (let i = 0; i < ch.length; i++) ch[i] = Math.tanh(ch[i] * drive) / Math.tanh(drive);
  }
  return buf;
}

/** Bitcrush / glitch. */
export function crush(buf, { bits = 6, hold = 6 } = {}) {
  const step = Math.pow(2, bits - 1);
  for (const ch of buf.data) {
    let last = 0;
    for (let i = 0; i < ch.length; i++) {
      if (i % hold === 0) last = Math.round(ch[i] * step) / step;
      ch[i] = last;
    }
  }
  return buf;
}

/** Tremolo/AM. */
export function tremolo(buf, { rate = 5, depth = 0.4 } = {}) {
  const sr = buf.sr;
  for (const ch of buf.data) {
    for (let i = 0; i < ch.length; i++) {
      ch[i] *= 1 - depth * (0.5 + 0.5 * Math.sin((2 * Math.PI * rate * i) / sr));
    }
  }
  return buf;
}

/** Normaliza para um pico alvo. */
export function normalize(buf, peak = 0.9) {
  let max = 0;
  for (const ch of buf.data) for (let i = 0; i < ch.length; i++) max = Math.max(max, Math.abs(ch[i]));
  if (max > 0) {
    const g = peak / max;
    for (const ch of buf.data) for (let i = 0; i < ch.length; i++) ch[i] *= g;
  }
  return buf;
}

/** Fade in/out linear. */
export function fade(buf, { in: fi = 0, out = 0 } = {}) {
  const sr = buf.sr;
  const ni = Math.floor(fi * sr);
  const no = Math.floor(out * sr);
  for (const ch of buf.data) {
    for (let i = 0; i < ni && i < ch.length; i++) ch[i] *= i / ni;
    for (let i = 0; i < no && i < ch.length; i++) ch[ch.length - 1 - i] *= i / no;
  }
  return buf;
}

/** Codifica WAV 16-bit PCM. */
export function encodeWav(buf) {
  const ch = buf.data.length;
  const n = buf.length;
  const bytes = 44 + n * ch * 2;
  const out = Buffer.alloc(bytes);
  out.write('RIFF', 0);
  out.writeUInt32LE(bytes - 8, 4);
  out.write('WAVE', 8);
  out.write('fmt ', 12);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(ch, 22);
  out.writeUInt32LE(buf.sr, 24);
  out.writeUInt32LE(buf.sr * ch * 2, 28);
  out.writeUInt16LE(ch * 2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(n * ch * 2, 40);
  let off = 44;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < ch; c++) {
      const v = Math.max(-1, Math.min(1, buf.data[c][i]));
      out.writeInt16LE(Math.round(v * 32767), off);
      off += 2;
    }
  }
  return out;
}

/** Decodifica WAV 16/32-bit PCM para AudioBuffer. */
export function decodeWav(data) {
  if (data.toString('ascii', 0, 4) !== 'RIFF') throw new Error('WAV invalido');
  let off = 12;
  let fmt = null;
  let pcm = null;
  while (off < data.length - 8) {
    const id = data.toString('ascii', off, off + 4);
    const size = data.readUInt32LE(off + 4);
    const body = off + 8;
    if (id === 'fmt ') {
      fmt = {
        format: data.readUInt16LE(body),
        channels: data.readUInt16LE(body + 2),
        sr: data.readUInt32LE(body + 4),
        bits: data.readUInt16LE(body + 14),
      };
    } else if (id === 'data') {
      pcm = data.subarray(body, body + size);
    }
    off = body + size + (size % 2);
  }
  if (!fmt || !pcm) throw new Error('WAV sem fmt/data');
  const ch = fmt.channels;
  const bytes = fmt.bits / 8;
  const n = Math.floor(pcm.length / (bytes * ch));
  const out = new AudioBuffer(n / fmt.sr, fmt.sr, Math.min(2, ch));
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < Math.min(2, ch); c++) {
      const p = i * ch * bytes + c * bytes;
      let v;
      if (fmt.bits === 16) v = pcm.readInt16LE(p) / 32768;
      else if (fmt.bits === 32) v = pcm.readFloatLE(p);
      else v = (pcm.readUInt8(p) - 128) / 128;
      out.data[c][i] = v;
    }
  }
  return out;
}

/** Reamostragem linear simples. */
export function resample(buf, targetSr = SR) {
  if (buf.sr === targetSr) return buf;
  const ratio = targetSr / buf.sr;
  const n = Math.floor(buf.length * ratio);
  const out = new AudioBuffer(n / targetSr, targetSr, buf.data.length);
  for (let c = 0; c < buf.data.length; c++) {
    const src = buf.data[c];
    const dst = out.data[c];
    for (let i = 0; i < n; i++) {
      const p = i / ratio;
      const i0 = Math.floor(p);
      const i1 = Math.min(src.length - 1, i0 + 1);
      const f = p - i0;
      dst[i] = src[i0] * (1 - f) + src[i1] * f;
    }
  }
  return out;
}

/** Altera a duracao (pitch + tempo juntos, como fita). */
export function timeStretch(buf, factor) {
  const n = Math.floor(buf.length / factor);
  const out = new AudioBuffer(n / buf.sr, buf.sr, buf.data.length);
  for (let c = 0; c < buf.data.length; c++) {
    const src = buf.data[c];
    const dst = out.data[c];
    for (let i = 0; i < n; i++) {
      const p = i * factor;
      const i0 = Math.floor(p);
      const i1 = Math.min(src.length - 1, i0 + 1);
      const f = p - i0;
      dst[i] = src[i0] * (1 - f) + src[i1] * f;
    }
  }
  return out;
}

/** Compressor/limitador suave no master. */
export function limiter(buf, threshold = 0.9, ratio = 8) {
  for (const ch of buf.data) {
    for (let i = 0; i < ch.length; i++) {
      const v = ch[i];
      const a = Math.abs(v);
      if (a > threshold) {
        const over = a - threshold;
        ch[i] = Math.sign(v) * (threshold + over / ratio);
      }
      ch[i] = Math.tanh(ch[i] * 1.05);
    }
  }
  return buf;
}
