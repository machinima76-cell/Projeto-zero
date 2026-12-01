#!/usr/bin/env node
/**
 * PROJETO ZERO — renderer/server.js
 * Servidor do estudio: entrega a interface, os modulos do motor (mesmos usados
 * na exportacao) e dispara renderizacoes em segundo plano.
 *
 *   npm run studio  ->  http://localhost:4321
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { EPISODE_SUMMARY } from '../episodes/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 4321);
const HOST = process.env.HOST || '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.md': 'text/markdown; charset=utf-8',
};

/** Downloads com nome de arquivo amigavel (Content-Disposition: attachment). */
const DOWNLOADS = {
  ep01: ['exports/PROJETO_ZERO_EP01.mp4', 'PROJETO_ZERO_EP01_1080p.mp4', 'video/mp4'],
  'ep01-compat': ['exports/PROJETO_ZERO_EP01_compat.mp4', 'PROJETO_ZERO_EP01_1080p_compat.mp4', 'video/mp4'],
  'ep01-720': ['exports/PROJETO_ZERO_EP01_720.mp4', 'PROJETO_ZERO_EP01_720p.mp4', 'video/mp4'],
  'ep01-540': ['exports/preview_540.mp4', 'PROJETO_ZERO_EP01_540p.mp4', 'video/mp4'],
  'ep01-webm': ['exports/PROJETO_ZERO_EP01.webm', 'PROJETO_ZERO_EP01.webm', 'video/webm'],
  'ep01-audio': ['exports/audio/ep01_mix.wav', 'PROJETO_ZERO_EP01_audio.wav', 'audio/wav'],
};

const ALLOWED_DIRS = new Set([
  'interface', 'core', 'characters', 'animations', 'environments', 'effects',
  'scenes', 'episodes', 'renderer', 'audio', 'exports', 'documentation', 'scripts',
]);

const jobs = new Map();
let jobSeq = 0;

function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.replace(/^\/+/, ''));
  if (!rel || rel.endsWith('/')) rel = path.join(rel, 'index.html');
  // raiz -> interface
  if (rel === 'index.html') rel = 'interface/index.html';
  const full = path.resolve(ROOT, rel);
  if (!full.startsWith(ROOT)) return notFound(res);
  const top = path.relative(ROOT, full).split(path.sep)[0];
  if (!ALLOWED_DIRS.has(top) && top !== 'index.html') {
    // permite arquivos soltos na raiz (README etc.)
    if (path.dirname(path.relative(ROOT, full)) !== '.') return notFound(res);
  }
  fs.stat(full, (err, st) => {
    if (err || !st.isFile()) return notFound(res);
    const ext = path.extname(full).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    const headers = { 'Content-Type': type, 'Cache-Control': 'no-cache' };
    // suporte a range para audio
    if (ext === '.wav' || ext === '.mp3' || ext === '.mp4') {
      const range = req.headers.range;
      if (range) {
        const [s, e] = range.replace(/bytes=/, '').split('-');
        const start = parseInt(s, 10);
        const end = e ? parseInt(e, 10) : st.size - 1;
        res.writeHead(206, {
          ...headers,
          'Content-Range': `bytes ${start}-${end}/${st.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
        });
        return fs.createReadStream(full, { start, end }).pipe(res);
      }
      headers['Accept-Ranges'] = 'bytes';
      headers['Content-Length'] = st.size;
    }
    res.writeHead(200, headers);
    fs.createReadStream(full).pipe(res);
  });
}

function notFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('404');
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => { data += c; });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch { resolve({}); }
    });
  });
}

function startRender(body) {
  const id = `job${++jobSeq}`;
  const ep = body.episode || 'ep01';
  const args = ['renderer/render-episode.js', ep];
  if (body.scale) args.push(`--scale=${body.scale}`);
  if (body.fps) args.push(`--fps=${body.fps}`);
  if (body.crf) args.push(`--crf=${body.crf}`);
  if (body.preset) args.push(`--preset=${body.preset}`);
  if (body.from != null) args.push(`--from=${body.from}`);
  if (body.to != null) args.push(`--to=${body.to}`);
  if (body.name) args.push(`--name=${body.name}`);
  if (body.timing) args.push(`--timing=${JSON.stringify(body.timing)}`);
  if (body.camera) args.push(`--camera=${JSON.stringify(body.camera)}`);
  if (body.noAudio) args.push('--no-audio');
  const progressFile = path.resolve(ROOT, 'exports', `.progress-${id}.json`);

  const child = spawn(process.execPath, args, { cwd: ROOT, env: process.env });
  const job = {
    id, episode: ep, status: 'running', started: Date.now(), log: [],
    progress: { frame: 0, total: 0, pct: 0 }, outPath: null, error: null,
  };
  jobs.set(id, job);

  child.stdout.on('data', (d) => {
    const s = d.toString();
    job.log.push(s);
    if (job.log.length > 400) job.log.shift();
    const m = s.match(/pronto: (.+\.mp4)/);
    if (m) job.outPath = m[1].trim();
    const p = s.match(/quadro (\d+)\/(\d+)/);
    if (p) {
      job.progress = { frame: Number(p[1]), total: Number(p[2]), pct: Math.round((Number(p[1]) / Number(p[2])) * 100) };
    }
  });
  child.stderr.on('data', (d) => {
    job.log.push(d.toString());
    if (job.log.length > 400) job.log.shift();
  });
  child.on('close', (code) => {
    job.status = code === 0 ? 'done' : 'error';
    job.finished = Date.now();
    if (code !== 0) job.error = job.log.slice(-12).join('');
    try { fs.unlinkSync(progressFile); } catch {}
  });
  return job;
}

function listExports() {
  const dir = path.join(ROOT, 'exports');
  const files = [];
  if (fs.existsSync(dir)) {
    for (const f of fs.readdirSync(dir)) {
      if (!/\.(mp4|webm|png|wav)$/i.test(f)) continue;
      const st = fs.statSync(path.join(dir, f));
      if (!st.isFile()) continue;
      files.push({ name: f, bytes: st.size, mtime: st.mtimeMs, url: `/exports/${encodeURIComponent(f)}` });
    }
  }
  return files.sort((a, b) => b.mtime - a.mtime);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;

  // ---- download direto (forca o navegador a salvar com nome legivel)
  const dl = p.match(/^\/download\/([\w-]+)$/);
  if (dl) {
    const item = DOWNLOADS[dl[1]];
    if (!item) return notFound(res);
    const [rel, filename, type] = item;
    const full = path.resolve(ROOT, rel);
    return fs.stat(full, (err, st) => {
      if (err || !st.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end(`arquivo ainda nao gerado: ${rel}\nrode npm run render`);
      }
      const range = req.headers.range;
      const base = {
        'Content-Type': type,
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-store',
      };
      if (range) {
        const [s0, e0] = range.replace(/bytes=/, '').split('-');
        const start = parseInt(s0, 10) || 0;
        const end = e0 ? parseInt(e0, 10) : st.size - 1;
        res.writeHead(206, { ...base, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
        return fs.createReadStream(full, { start, end }).pipe(res);
      }
      res.writeHead(200, { ...base, 'Content-Length': st.size });
      fs.createReadStream(full).pipe(res);
    });
  }

  // ---- API
  if (p === '/api/episodes') return json(res, 200, EPISODE_SUMMARY);
  const epMatch = p.match(/^\/api\/episode\/(\w+)$/);
  if (epMatch) {
    const { getEpisode } = await import('../episodes/index.js');
    const ep = getEpisode(epMatch[1]);
    return json(res, 200, {
      id: ep.id, title: ep.title, number: ep.number, duration: ep.duration, fps: ep.fps,
      width: ep.width, height: ep.height, synopsis: ep.synopsis, cast: ep.cast,
      environments: ep.environments,
      scenes: ep.scenes.map((s) => ({ id: s.id, name: s.name, start: s.start, end: s.end, env: s.envId, newStart: s.newStart, newEnd: s.newEnd })),
      subtitles: ep.subtitles,
      lines: ep.lines,
      audio: ep.audio.map((a) => ({ t: a.t, type: a.type, cue: a.cue, gain: a.gain })),
      overlay: ep.overlay,
    });
  }
  if (p === '/api/characters') {
    const { CHARACTER_LIST } = await import('../characters/definitions.js');
    return json(res, 200, CHARACTER_LIST.map((c) => ({ id: c.id, name: c.name, role: c.role, symbol: c.symbol, accent: c.accent })));
  }
  if (p === '/api/environments') {
    const { ENV_LIST } = await import('../environments/index.js');
    return json(res, 200, ENV_LIST.map((e) => ({ id: e.id, name: e.name, description: e.description, groundY: e.groundY })));
  }
  if (p === '/api/clips') {
    const { CLIP_NAMES, CLIPS } = await import('../animations/clips.js');
    return json(res, 200, CLIP_NAMES.map((n) => ({ name: n, dur: CLIPS[n].dur, loop: CLIPS[n].loop })));
  }
  if (p === '/api/exports') return json(res, 200, listExports());
  if (p === '/api/jobs') return json(res, 200, [...jobs.values()].map((j) => ({ ...j, log: j.log.slice(-6) })));
  const jobMatch = p.match(/^\/api\/jobs\/(\w+)$/);
  if (jobMatch) {
    const job = jobs.get(jobMatch[1]);
    if (!job) return json(res, 404, { error: 'job nao encontrado' });
    return json(res, 200, { ...job, log: job.log.slice(-8) });
  }
  if (p === '/api/render' && req.method === 'POST') {
    const body = await readBody(req);
    const job = startRender(body);
    return json(res, 200, { id: job.id, status: job.status });
  }

  // ---- estaticos
  return serveStatic(req, res, p);
});

server.listen(PORT, HOST, () => {
  console.log(`\n  PROJETO ZERO — estudio de producao`);
  console.log(`  http://localhost:${PORT}\n`);
});
