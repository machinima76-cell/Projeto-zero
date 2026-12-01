import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
import { drawCharacter } from '../characters/render.js';
import { makeRig } from '../core/rig.js';
import { walk, run, sneak } from '../animations/locomotion.js';
GlobalFonts.registerFromPath('interface/fonts/orbitron-700.ttf', 'Orbitron');
const W=1900,H=1400;
const c=createCanvas(W,H); const ctx=c.getContext('2d');
ctx.fillStyle='#08111c'; ctx.fillRect(0,0,W,H);
const rig=makeRig('madson');
function strip(fn, y, scale, label){
  ctx.strokeStyle='rgba(120,180,220,0.3)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke();
  for(let i=0;i<8;i++){
    const pose=fn(i/8);
    const J=rig.solve(pose,0,0);
    ctx.save(); ctx.translate(130+i*230, y); ctx.scale(scale,scale);
    drawCharacter(ctx,'madson',J,{time:i*0.1});
    ctx.restore();
  }
  ctx.fillStyle='rgba(160,220,255,0.8)'; ctx.font='24px Orbitron'; ctx.fillText(label, 20, y-330);
}
strip((p)=>walk(p,{}), 600, 0.55, 'WALK');
strip((p)=>run(p,{}), 1050, 0.55, 'RUN');
strip((p)=>sneak(p,{}), 1400, 0.55, 'SNEAK');
fs.writeFileSync('/tmp/cycles.png', c.toBuffer('image/png'));
console.log('ok');
