import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
import { drawCharacter } from '../characters/render.js';
import { makeRig } from '../core/rig.js';
import { walk, run, idle } from '../animations/locomotion.js';

GlobalFonts.registerFromPath('interface/fonts/orbitron-700.ttf', 'Orbitron');
const W=1800,H=1100;
const c=createCanvas(W,H); const ctx=c.getContext('2d');
const g=ctx.createLinearGradient(0,0,0,H);
g.addColorStop(0,'#0c1826'); g.addColorStop(1,'#05070a');
ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
ctx.strokeStyle='rgba(120,180,220,0.25)'; ctx.lineWidth=2;
ctx.beginPath(); ctx.moveTo(0,880); ctx.lineTo(W,880); ctx.stroke();
['madson','vektor','nex','zero'].forEach((id,i)=>{
  const rig=makeRig(id);
  const t=i*0.7;
  const pose=idle(t); pose.headTurn=0.5;
  const J=rig.solve(pose,880,190+i*440);
  drawCharacter(ctx,id,J,{time:t,energy:1});
  ctx.fillStyle='rgba(255,255,255,0.7)'; ctx.font='26px Orbitron'; ctx.textAlign='center';
  ctx.fillText(id.toUpperCase(),190+i*440,950);
});
// walk strip
const rigW=makeRig('madson');
ctx.save(); ctx.translate(0,0);
for(let i=0;i<8;i++){
  const pose=walk(i/8,{});
  const J=rigW.solve(pose,0,0);
  ctx.save(); ctx.translate(120+i*215, 1080); ctx.scale(0.42,0.42);
  drawCharacter(ctx,'madson',J,{time:i*0.1});
  ctx.restore();
}
ctx.restore();
fs.writeFileSync('/tmp/sheet2.png', c.toBuffer('image/png'));
console.log('ok');
