#!/usr/bin/env node
/** PROJETO ZERO — scripts/build-audio.js : monta a trilha do episodio. */
import path from 'node:path';
import { getEpisode } from '../episodes/index.js';
import { writeEpisodeAudio } from '../audio/mix.js';

const id = process.argv[2] || 'ep01';
const ep = getEpisode(id);
const out = path.resolve(`exports/audio/${id}_mix.wav`);
const t0 = Date.now();
const res = writeEpisodeAudio(ep, out);
console.log(`audio: ${res.path}  (${res.duration.toFixed(1)}s em ${((Date.now()-t0)/1000).toFixed(1)}s)`);
console.log('mix:', JSON.stringify(res.report));
