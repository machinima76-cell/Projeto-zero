import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { create as city } from '../environments/city.js';
import { Camera } from '../core/camera.js';
import { VIDEO } from '../core/config.js';
GlobalFonts.registerFromPath('interface/fonts/orbitron-700.ttf', 'Orbitron');
GlobalFonts.registerFromPath('interface/fonts/rajdhani-500.ttf', 'Rajdhani');
const c = createCanvas(VIDEO.width, VIDEO.height);
const ctx = c.getContext('2d');
const cam = new Camera(); cam.set({x:0,y:960,zoom:1}); cam.update(0);
const env = city();
// instrument save/restore balance
let depth=0, maxDepth=0, calls=0;
const os=ctx.save.bind(ctx), orr=ctx.restore.bind(ctx);
let bad=[];
try{ env.draw(ctx,{cam,t:1}); }catch(e){ console.log('ERR',e.message); }
const m = ctx.getTransform();
console.log('transform after draw', m.a.toFixed(3), m.b.toFixed(3), m.c.toFixed(3), m.d.toFixed(3), m.e.toFixed(2), m.f.toFixed(2));
