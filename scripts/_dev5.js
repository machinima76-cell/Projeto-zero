import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
import { getEnvironmentInstance } from '../environments/index.js';
import { drawCharacter } from '../characters/render.js';
import { makeRig, solvePlanted } from '../core/rig.js';
import { idle, walk } from '../animations/locomotion.js';
import { Camera } from '../core/camera.js';
import { VIDEO } from '../core/config.js';
import { drawFrame } from '../renderer/pipeline.js';

for (const f of ['orbitron-700','orbitron-500','rajdhani-400','rajdhani-500','rajdhani-600'])
  GlobalFonts.registerFromPath(`interface/fonts/${f}.ttf`, f.startsWith('orbitron')?'Orbitron':'Rajdhani');

const c = createCanvas(VIDEO.width, VIDEO.height);
const ctx = c.getContext('2d');
const cases = [
  { env:'city', t:2, cam:{x:0,y:1050,zoom:1.05}, char:'madson', clip:'walk', px:0 },
  { env:'underground', t:2, cam:{x:100,y:1100,zoom:1.15}, char:'madson', clip:'idle', px:60 },
  { env:'orderbase', t:2, cam:{x:0,y:1050,zoom:1.1}, char:'vektor', clip:'idle', px:-40 },
  { env:'bridge', t:2, cam:{x:0,y:1050,zoom:1.0}, char:'nex', clip:'idle', px:0 },
];
for (const cs of cases) {
  const env = getEnvironmentInstance(cs.env);
  const cam = new Camera(); cam.set(cs.cam);
  const rig = makeRig(cs.char);
  const pose = cs.clip==='walk'? walk(0.2,{}) : idle(cs.t);
  const { J } = solvePlanted(pose, rig.metric, env.groundY, cs.px);
  const fx = cs.env==='underground' ? [
    { type:'floorSigil', x:430, y:1450, size:280, power:1, t0:0, dur:1e6 },
    { type:'artifact', x:430, y:980, size:120, power:1, t0:0, dur:1e6 },
  ] : cs.env==='orderbase' ? [{ type:'orderConsole', x:-380, y:1450, w:260, h:160, t0:0, dur:1e6 }] : [];
  drawFrame(ctx, {
    env, cam, t: cs.t,
    actors: [{ char: cs.char, J, opts:{ time: cs.t } }],
    propsBack: fx, effects: [], overlay: null,
    post: { letterbox: 0.05, grain: true },
  });
  fs.writeFileSync(`/tmp/env_${cs.env}.png`, c.toBuffer('image/png'));
}
console.log('ok');
