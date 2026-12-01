import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
import { create as city } from '../environments/city.js';
import { drawCharacter } from '../characters/render.js';
import { makeRig, solvePlanted } from '../core/rig.js';
import { idle, walk } from '../animations/locomotion.js';
import { Camera } from '../core/camera.js';
import { VIDEO } from '../core/config.js';

GlobalFonts.registerFromPath('interface/fonts/orbitron-700.ttf', 'Orbitron');
GlobalFonts.registerFromPath('interface/fonts/rajdhani-500.ttf', 'Rajdhani');
GlobalFonts.registerFromPath('interface/fonts/rajdhani-600.ttf', 'Rajdhani');
GlobalFonts.registerFromPath('interface/fonts/rajdhani-400.ttf', 'Rajdhani');

const c = createCanvas(VIDEO.width, VIDEO.height);
const ctx = c.getContext('2d');
const cam = new Camera(); cam.update(0);
const env = city();
const rig = makeRig('madson');
for (const [i, cfg] of [
  {x:0, zoom:1, camY:960, out:'/tmp/city_a.png', t:2},
  {x:200, zoom:1.6, camY:1180, out:'/tmp/city_b.png', t:5},
  {x:600, zoom:2.4, camY:1250, out:'/tmp/city_c.png', t:7},
].entries()) {
  cam.set({x: cfg.x, y: cfg.camY, zoom: cfg.zoom});
  cam.update(0.016);
  ctx.fillStyle='#000'; ctx.fillRect(0,0,1080,1920);
  env.draw(ctx, {cam, t: cfg.t});
  const pose = i===0 ? walk(0.18,{}) : idle(cfg.t);
  const {J} = solvePlanted(pose, rig.metric, 1450, cfg.x);
  drawCharacter(ctx, 'madson', J, {time: cfg.t});
  fs.writeFileSync(cfg.out, c.toBuffer('image/png'));
}
console.log('done');
