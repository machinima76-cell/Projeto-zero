/**
 * PROJETO ZERO — interface/app.js
 * Estudio de producao: usa EXATAMENTE os mesmos modulos do renderizador final.
 * O que aparece no canvas e o que sai no MP4.
 */

import { createEpisode } from '../episodes/ep01.js';
import { drawFrame } from '../renderer/pipeline.js';
import { Camera } from '../core/camera.js';
import { makeRig, solvePlanted, metricsFor } from '../core/rig.js';
import { drawCharacter } from '../characters/render.js';
import { CHARACTER_LIST } from '../characters/definitions.js';
import { ENV_LIST, getEnvironmentInstance } from '../environments/index.js';
import { CLIPS, CLIP_NAMES } from '../animations/clips.js';
import { PALETTE, VIDEO } from '../core/config.js';
import { rgba, TAU } from '../core/math.js';

const W = VIDEO.width;
const H = VIDEO.height;
const PREVIEW_SCALE = 0.5;

const canvas = document.getElementById('preview');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = true;

const $ = (id) => document.getElementById(id);
const state = {
  mode: 'episode',
  t: 0,
  playing: false,
  loop: false,
  timing: {},
  camera: {},
  selectedScene: 's01',
  char: 'madson',
  env: 'city',
  clip: 'walk',
  clipTime: 0,
  audioOn: false,
};

let ep = createEpisode();
let camera = new Camera();

/* ------------------------------------------------------------------ util */
function fmtTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const cs = Math.floor((s % 1) * 100);
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const setStatus = (txt, busy = false) => {
  const el = $('status');
  el.className = 'status' + (busy ? ' busy' : '');
  el.querySelector('span').textContent = txt;
};

function applyCameraOverride(frame) {
  const ov = state.camera[frame.sceneId];
  if (!ov) return;
  const base = frame.camState || { x: frame.cam.x, y: frame.cam.y, zoom: frame.cam.zoom, roll: frame.cam.roll };
  frame.cam.set({
    x: base.x + (ov.x || 0),
    y: base.y + (ov.y || 0),
    zoom: base.zoom * (ov.zoom || 1),
    roll: base.roll || 0,
    shakeX: frame.cam.shakeX,
    shakeY: frame.cam.shakeY,
    shakeRot: frame.cam.shakeRot,
  });
}

/* --------------------------------------------------- cenario de estudio */
const studioEnv = {
  draw(c) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b1620');
    g.addColorStop(0.55, '#070c12');
    g.addColorStop(1, '#03060a');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // grade de chao
    c.strokeStyle = 'rgba(34,224,255,0.06)';
    c.lineWidth = 2;
    for (let i = 0; i <= 12; i++) {
      const x = (i / 12) * W;
      c.beginPath();
      c.moveTo(x, H * 0.72);
      c.lineTo(H * 0.35 + x * 1.3 - W * 0.1, H);
      c.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const y = H * 0.72 + Math.pow(i / 6, 2) * H * 0.28;
      c.strokeStyle = `rgba(34,224,255,${0.09 - i * 0.012})`;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(W, y);
      c.stroke();
    }
    c.strokeStyle = 'rgba(34,224,255,0.25)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, H * 0.72);
    c.lineTo(W, H * 0.72);
    c.stroke();
  },
};

/* ------------------------------------------------------------ render */
function renderAt(t) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.scale(PREVIEW_SCALE, PREVIEW_SCALE);
  ctx.clearRect(0, 0, W, H);

  if (state.mode === 'episode') {
    const frame = ep.sample(t);
    applyCameraOverride(frame);
    drawFrame(ctx, frame);
    updateReadouts(frame, t);
  } else {
    drawStudio(t);
  }
  ctx.restore();
}

function drawStudio(t) {
  const isEnv = state.mode === 'environment';
  const env = isEnv ? getEnvironmentInstance(state.env) : studioEnv;
  const groundY = isEnv ? env.groundY ?? 1450 : H * 0.72 + 60;
  camera.set({ x: 0, y: H / 2 + 20, zoom: 1.12 });

  const charId = state.char;
  const rig = makeRig(charId);
  const clipName = state.mode === 'character' ? state.clip : state.clip;
  const clip = CLIPS[clipName] || CLIPS.idle;
  const clipT = clip.loop ? (clipName === 'walk' || clipName === 'run' || clipName === 'sneak' ? t * 1.35 : t) : state.clipTime % clip.dur;
  let pose;
  if (state.mode === 'clip') {
    pose = clip.fn(clipT, {});
  } else {
    pose = (CLIPS[clipName] || CLIPS.idle).fn(clipT, {});
  }
  pose.headTurn = 0.5;
  const { J } = solvePlanted(pose, rig.metric, groundY, 0);

  const frame = {
    env,
    cam: camera,
    t,
    sceneT: t,
    actors: [{ char: charId, J, opts: { time: t, energy: 1 } }],
    effects: [],
    propsBack: [],
    propsFront: [],
    overlay: null,
    post: { letterbox: 0.05, vignette: 0.7, grainAlpha: 0.04 },
  };
  drawFrame(ctx, frame);

  // etiquetas de estudio
  ctx.save();
  ctx.font = '700 26px Orbitron';
  ctx.fillStyle = 'rgba(34,224,255,0.85)';
  ctx.textAlign = 'left';
  if (state.mode === 'character') {
    const cdef = CHARACTER_LIST.find((c) => c.id === charId);
    ctx.fillText(cdef.name, 44, 96);
    ctx.font = '500 22px Rajdhani';
    ctx.fillStyle = 'rgba(160,200,220,0.6)';
    ctx.fillText(cdef.role.toUpperCase(), 44, 130);
  } else if (state.mode === 'environment') {
    const e = ENV_LIST.find((x) => x.id === state.env);
    ctx.font = '700 26px Orbitron';
    ctx.fillStyle = 'rgba(34,224,255,0.85)';
    ctx.fillText(e.name.toUpperCase(), 44, 96);
    ctx.font = '500 20px Rajdhani';
    ctx.fillStyle = 'rgba(160,200,220,0.6)';
    ctx.fillText(e.description, 44, 128);
  } else {
    ctx.fillText(clipName.toUpperCase(), 44, 96);
    // barra de progresso do clipe
    ctx.fillStyle = 'rgba(34,224,255,0.15)';
    ctx.fillRect(44, 112, 300, 4);
    ctx.fillStyle = '#22e0ff';
    ctx.fillRect(44, 112, 300 * ((state.clipTime % clip.dur) / clip.dur), 4);
  }
  ctx.restore();

  $('roScene').textContent = state.mode === 'environment' ? 'cenário' : state.mode === 'character' ? 'personagem' : 'clipe';
  $('roTime').textContent = t.toFixed(2) + 's';
  $('roFrame').textContent = Math.floor(t * 24);
  $('roCam').textContent = `1.12×`;
  $('roActors').textContent = charId;
}

function updateReadouts(frame, t) {
  $('roScene').textContent = frame.sceneName || '—';
  $('roTime').textContent = t.toFixed(2) + 's';
  $('roFrame').textContent = Math.floor(t * 24);
  const cam = frame.cam;
  $('roCam').textContent = `${cam.zoom.toFixed(2)}×  y${Math.round(cam.y)}`;
  $('roActors').textContent = frame.actors.map((a) => (a.opts?.ghost ? `${a.char}*` : a.char)).join(' · ') || '—';
  $('stageMeta').textContent = `${frame.sceneName || ''} · ${frame.sceneId}`;
  $('tcCur').textContent = fmtTime(t);
}

/* --------------------------------------------------------- playback */
let last = performance.now();
let rafId = null;

function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (state.playing) {
    state.t += dt;
    if (state.mode === 'clip' || state.mode === 'character') state.clipTime += dt;
    if (state.t >= ep.duration) {
      if (state.loop) {
        state.t = 0;
        seekAudio(0);
      } else {
        state.t = ep.duration;
        pause();
      }
    }
    // audio sync
    if (state.audioOn && audioEl && !audioEl.paused && Math.abs(audioEl.currentTime - state.t) > 0.25) {
      audioEl.currentTime = Math.min(state.t, ep.duration);
    }
    $('scrub').value = state.t;
    $('playhead').style.left = `${(state.t / ep.duration) * 100}%`;
    $('tcCur').textContent = fmtTime(state.t);
  }
  renderAt(state.t);
  rafId = requestAnimationFrame(loop);
}

function play() {
  state.playing = true;
  $('btnPlay').textContent = '❚❚';
  if (state.audioOn && audioEl) {
    audioEl.currentTime = Math.min(state.t, ep.duration);
    audioEl.play().catch(() => {});
  }
}
function pause() {
  state.playing = false;
  $('btnPlay').textContent = '▶';
  audioEl?.pause();
}
function seek(t) {
  state.t = clamp(t, 0, ep.duration);
  $('scrub').value = state.t;
  $('playhead').style.left = `${(state.t / ep.duration) * 100}%`;
  $('tcCur').textContent = fmtTime(state.t);
  seekAudio(state.t);
  if (!state.playing) renderAt(state.t);
}
function seekAudio(t) {
  if (audioEl && state.audioOn) {
    audioEl.currentTime = clamp(t, 0, audioEl.duration || ep.duration);
  }
}

/* --------------------------------------------------------- biblioteca */
function buildLibrary() {
  const cl = $('charList');
  cl.innerHTML = '';
  for (const c of CHARACTER_LIST) {
    const el = document.createElement('div');
    el.className = 'char-item' + (c.id === state.char ? ' on' : '');
    el.innerHTML = `<div class="char-swatch" style="color:${c.symbolColor}"><span></span></div>
      <div class="char-name">${c.name}</div><div class="char-role">${c.role}</div>`;
    el.onclick = () => {
      state.char = c.id;
      setMode('character');
      buildLibrary();
    };
    cl.appendChild(el);
  }

  const el2 = $('envList');
  el2.innerHTML = '';
  for (const e of ENV_LIST) {
    const el = document.createElement('div');
    el.className = 'env-item' + (e.id === state.env ? ' on' : '');
    el.innerHTML = `<b>${e.name.toUpperCase()}</b><small>${e.description}</small>`;
    el.onclick = () => {
      state.env = e.id;
      setMode('environment');
      buildLibrary();
    };
    el2.appendChild(el);
  }

  const cl3 = $('clipList');
  cl3.innerHTML = '';
  for (const n of CLIP_NAMES) {
    const el = document.createElement('div');
    el.className = 'chip' + (n === state.clip ? ' on' : '');
    el.textContent = n;
    el.onclick = () => {
      state.clip = n;
      state.clipTime = 0;
      setMode('clip');
      buildLibrary();
    };
    cl3.appendChild(el);
  }
}

function setMode(mode) {
  state.mode = mode;
  document.querySelectorAll('#modeSwitch button').forEach((b) => b.classList.toggle('on', b.dataset.mode === mode));
  if (mode === 'episode') {
    $('stageMeta').textContent = 'episódio completo';
    $('scrub').max = ep.duration;
  } else {
    $('stageMeta').textContent = mode === 'character' ? 'estudo de personagem' : mode === 'environment' ? 'estudo de cenário' : 'biblioteca de animação';
  }
  state.playing = false;
  $('btnPlay').textContent = '▶';
  audioEl?.pause();
  renderAt(state.t);
}

/* ------------------------------------------------------------ timeline */
function buildTimeline() {
  const tracks = $('tlTracks');
  const ruler = $('tlRuler');
  tracks.innerHTML = '';
  ruler.innerHTML = '';
  const dur = ep.duration;

  for (let s = 0; s <= dur; s += 5) {
    const el = document.createElement('div');
    el.className = 'tl-tick';
    el.style.left = `${(s / dur) * 100}%`;
    el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    ruler.appendChild(el);
  }

  for (const sc of ep.scenes) {
    const start = sc.newStart ?? sc.start;
    const end = sc.newEnd ?? sc.end;
    const el = document.createElement('div');
    el.className = 'tl-scene' + (sc.id === state.selectedScene ? ' on' : '');
    el.style.left = `${(start / dur) * 100}%`;
    el.style.width = `${((end - start) / dur) * 100}%`;
    el.innerHTML = `<b>${sc.id.toUpperCase()}</b><small>${sc.name}</small>`;
    el.onclick = (e) => {
      e.stopPropagation();
      state.selectedScene = sc.id;
      $('sceneSelect').value = sc.id;
      syncInspector();
      seek(start);
      buildTimeline();
    };
    tracks.appendChild(el);
  }

  for (const sub of ep.subtitles) {
    const el = document.createElement('div');
    el.className = 'tl-sub';
    el.style.left = `${(sub.from / dur) * 100}%`;
    el.style.width = `${Math.max(3, ((sub.to - sub.from) / dur) * 100)}%`;
    el.textContent = sub.speaker ? `${sub.speaker}: ${sub.text}` : sub.text;
    el.title = sub.text;
    tracks.appendChild(el);
  }

  const lanes = { ambience: 0, sfx: 1, music: 2 };
  for (const cue of ep.audio) {
    const el = document.createElement('div');
    el.className = `tl-audio ${cue.type}`;
    el.style.left = `${(cue.t / dur) * 100}%`;
    el.style.width = `${Math.max(0.4, ((cue.dur || 1.5) / dur) * 100)}%`;
    el.style.top = `${74 + (lanes[cue.type] ?? 0) * 10}px`;
    el.title = `${cue.type}: ${cue.cue}`;
    tracks.appendChild(el);
  }
  for (const line of ep.lines) {
    const el = document.createElement('div');
    el.className = 'tl-audio voice';
    el.style.left = `${(line.from / dur) * 100}%`;
    el.style.width = `${Math.max(0.6, ((line.to - line.from) / dur) * 100)}%`;
    el.style.top = '104px';
    el.title = `voz: ${line.text}`;
    tracks.appendChild(el);
  }

  $('playhead').style.left = `${(state.t / dur) * 100}%`;
  $('scrub').max = dur;
  $('tcTot').textContent = fmtTime(dur);
  $('durLabel').textContent = dur.toFixed(1) + 's';
  $('sceneCount').textContent = ep.scenes.length;
}

$('tlBody')?.addEventListener('click', (e) => {
  const rect = e.currentTarget.getBoundingClientRect();
  const p = clamp((e.clientX - rect.left) / rect.width, 0, 1);
  seek(p * ep.duration);
});

/* ------------------------------------------------------------ inspector */
function buildSceneSelect() {
  const sel = $('sceneSelect');
  sel.innerHTML = '';
  for (const sc of ep.scenes) {
    const o = document.createElement('option');
    o.value = sc.id;
    o.textContent = `${sc.id.toUpperCase()} — ${sc.name}`;
    sel.appendChild(o);
  }
  sel.value = state.selectedScene;
  sel.onchange = () => {
    state.selectedScene = sel.value;
    syncInspector();
    const sc = ep.scenes.find((s) => s.id === sel.value);
    seek(sc.newStart ?? sc.start);
    buildTimeline();
  };
}

function syncInspector() {
  const sc = ep.scenes.find((s) => s.id === state.selectedScene) || ep.scenes[0];
  $('sceneStart').value = fmtTime(sc.newStart ?? sc.start);
  $('sceneDur').value = ((sc.newEnd ?? sc.end) - (sc.newStart ?? sc.start)).toFixed(1);
  $('sceneEnv').value = ENV_LIST.find((e) => e.id === sc.envId)?.name || sc.envId;
  const ov = state.camera[sc.id] || { zoom: 1, y: 0 };
  $('camZoom').value = ov.zoom;
  $('camY').value = ov.y;
  $('camZoomVal').textContent = Number(ov.zoom).toFixed(2);
  $('camYVal').textContent = Math.round(ov.y);
}

$('camZoom').oninput = () => {
  const ov = state.camera[state.selectedScene] || { zoom: 1, y: 0 };
  ov.zoom = Number($('camZoom').value);
  state.camera[state.selectedScene] = ov;
  $('camZoomVal').textContent = ov.zoom.toFixed(2);
  renderAt(state.t);
};
$('camY').oninput = () => {
  const ov = state.camera[state.selectedScene] || { zoom: 1, y: 0 };
  ov.y = Number($('camY').value);
  state.camera[state.selectedScene] = ov;
  $('camYVal').textContent = Math.round(ov.y);
  renderAt(state.t);
};
$('btnCamReset').onclick = () => {
  delete state.camera[state.selectedScene];
  syncInspector();
  renderAt(state.t);
};

$('btnApplyTiming').onclick = () => {
  const d = parseFloat($('sceneDur').value);
  if (!Number.isFinite(d) || d < 2) return;
  // guarda a duracao original como referencia
  const sc = ep.scenes.find((s) => s.id === state.selectedScene);
  state.timing[sc.id] = d;
  rebuildEpisode();
};

function rebuildEpisode() {
  const prev = state.t;
  ep = createEpisode({ timing: state.timing });
  state.t = clamp(prev, 0, ep.duration);
  buildTimeline();
  buildSceneSelect();
  syncInspector();
  buildAudioList();
  seek(state.t);
  setStatus('duração atualizada');
  setTimeout(() => setStatus('pronto'), 1600);
}

/* --------------------------------------------------------------- audio */
let audioEl = null;
let audioCtx = null;
let audioBuffer = null;

function buildAudioList() {
  const box = $('audioList');
  box.innerHTML = '';
  const lines = ep.lines.slice(0, 8);
  for (const l of lines) {
    const el = document.createElement('div');
    el.className = 'audio-cue';
    el.innerHTML = `<b>${fmtTime(l.from).slice(0, 5)}</b><span class="voice">${l.voice}</span><span>${l.text.slice(0, 42)}…</span>`;
    box.appendChild(el);
  }
  const mus = ep.audio.filter((a) => a.type === 'music').length;
  const sfx = ep.audio.filter((a) => a.type !== 'music').length;
  const el = document.createElement('div');
  el.className = 'audio-cue';
  el.innerHTML = `<b>total</b><span>${mus} trilhas</span><span>${sfx} efeitos</span>`;
  box.appendChild(el);
}

$('btnAudioLoad').onclick = async () => {
  $('audioState').textContent = 'carregando…';
  try {
    const res = await fetch('/exports/audio/ep01_mix.wav');
    if (!res.ok) throw new Error('mix não encontrado — rode npm run audio');
    const buf = await res.arrayBuffer();
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    audioBuffer = await audioCtx.decodeAudioData(buf);
    if (!audioEl) {
      audioEl = new Audio('/exports/audio/ep01_mix.wav');
      audioEl.preload = 'auto';
    }
    state.audioOn = true;
    $('btnAudio').classList.add('on');
    $('audioState').textContent = `${audioBuffer.duration.toFixed(1)}s · 44.1 kHz`;
    if (state.playing) {
      audioEl.currentTime = state.t;
      audioEl.play().catch(() => {});
    }
  } catch (e) {
    $('audioState').textContent = 'falhou';
    console.warn(e);
  }
};

$('btnAudio').onclick = () => {
  if (!audioEl) return $('btnAudioLoad').click();
  state.audioOn = !state.audioOn;
  $('btnAudio').classList.toggle('on', state.audioOn);
  if (state.audioOn) {
    audioEl.currentTime = state.t;
    if (state.playing) audioEl.play().catch(() => {});
  } else audioEl.pause();
};

/* -------------------------------------------------------------- render */
let pollTimer = null;

$('btnRender').onclick = async () => {
  const body = {
    episode: 'ep01',
    scale: parseFloat($('rScale').value),
    fps: parseInt($('rFps').value, 10),
    crf: parseInt($('rCrf').value, 10),
    preset: $('rPreset').value,
    timing: Object.keys(state.timing).length ? state.timing : undefined,
    camera: Object.keys(state.camera).length ? state.camera : undefined,
  };
  setStatus('renderizando…', true);
  $('rBar').style.width = '0%';
  $('rText').textContent = 'iniciando';
  try {
    const res = await fetch('/api/render', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const job = await res.json();
    pollJob(job.id);
  } catch (e) {
    setStatus('falha no render');
    $('rText').textContent = 'falha';
  }
};

function pollJob(id) {
  clearInterval(pollTimer);
  pollTimer = setInterval(async () => {
    try {
      const res = await fetch(`/api/jobs/${id}`);
      const job = await res.json();
      if (job.progress?.total) {
        $('rBar').style.width = `${job.progress.pct}%`;
        $('rText').textContent = `${job.progress.pct}% · quadro ${job.progress.frame}/${job.progress.total}`;
      }
      if (job.status === 'done') {
        clearInterval(pollTimer);
        $('rBar').style.width = '100%';
        $('rText').textContent = 'concluído';
        setStatus('MP4 pronto');
        refreshExports();
      } else if (job.status === 'error') {
        clearInterval(pollTimer);
        $('rText').textContent = 'erro';
        setStatus('erro no render');
        console.error(job.log);
      }
    } catch (e) { /* ignora */ }
  }, 900);
}

async function refreshExports() {
  try {
    const res = await fetch('/api/exports');
    const files = await res.json();
    const box = $('exportsList');
    box.innerHTML = '';
    for (const f of files.slice(0, 8)) {
      const el = document.createElement('div');
      el.className = 'export-item';
      const playable = /\.(mp4|webm|wav|mp3)$/i.test(f.name);
      el.innerHTML = `<span>${f.name}</span>`
        + (playable ? `<a class="play" href="${f.url}" target="_blank" rel="noopener">▶ ver</a>` : '')
        + `<a href="${f.url}" download>${(f.bytes / 1e6).toFixed(1)} MB ↓</a>`;
      box.appendChild(el);
    }
  } catch (e) { /* ignora */ }
}

/* --------------------------------------------------------- webm export */
$('btnWebm').onclick = async () => {
  if (!window.MediaRecorder) {
    setStatus('WebM não suportado');
    return;
  }
  setStatus('gravando WebM…', true);
  state.loop = false;
  setMode('episode');
  seek(0);
  const stream = canvas.captureStream(24);
  let dest = null;
  if (audioBuffer && audioCtx) {
    dest = audioCtx.createMediaStreamDestination();
    const src = audioCtx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(dest);
    src.start();
    for (const tr of dest.stream.getAudioTracks()) stream.addTrack(tr);
  }
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus' : 'video/webm';
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = () => {
    const blob = new Blob(chunks, { type: 'video/webm' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'PROJETO_ZERO_EP01.webm';
    a.click();
    setStatus('WebM exportado');
    $('rText').textContent = `${(blob.size / 1e6).toFixed(1)} MB`;
  };
  rec.start();
  play();
  const stopAt = ep.duration * 1000;
  setTimeout(() => {
    rec.stop();
    pause();
  }, stopAt);
};

/* ------------------------------------------------------------- events */
$('btnPlay').onclick = () => (state.playing ? pause() : play());
$('btnStart').onclick = () => seek(0);
$('btnEnd').onclick = () => seek(ep.duration - 0.05);
$('btnPrevFrame').onclick = () => { pause(); seek(state.t - 1 / 24); };
$('btnNextFrame').onclick = () => { pause(); seek(state.t + 1 / 24); };
$('btnLoop').onclick = () => {
  state.loop = !state.loop;
  $('btnLoop').classList.toggle('on', state.loop);
};
$('scrub').oninput = (e) => { pause(); seek(parseFloat(e.target.value)); };
document.querySelectorAll('#modeSwitch button').forEach((b) => {
  b.onclick = () => setMode(b.dataset.mode);
});
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  if (e.code === 'Space') { e.preventDefault(); state.playing ? pause() : play(); }
  if (e.code === 'ArrowRight') { pause(); seek(state.t + (e.shiftKey ? 1 : 1 / 24)); }
  if (e.code === 'ArrowLeft') { pause(); seek(state.t - (e.shiftKey ? 1 : 1 / 24)); }
  if (e.code === 'Home') seek(0);
  if (e.code === 'End') seek(ep.duration - 0.05);
});

/* --------------------------------------------------------------- boot */
function boot() {
  $('tcTot').textContent = fmtTime(ep.duration);
  buildLibrary();
  buildTimeline();
  buildSceneSelect();
  syncInspector();
  buildAudioList();
  refreshExports();
  setMode('episode');
  seek(0);
  rafId = requestAnimationFrame(loop);
  setStatus('pronto');
  // aviso de audio
  fetch('/exports/audio/ep01_mix.wav', { method: 'HEAD' }).then((r) => {
    $('audioState').textContent = r.ok ? 'mix disponível' : 'mix ausente';
  });
}
boot();
