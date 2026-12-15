import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const css=readFileSync(new URL('../ai-assist.css',import.meta.url),'utf8');
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const sprite=readFileSync(new URL('../assets/chang-bird-16-sprite.webp',import.meta.url));
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');

test('Chang•Bird has a square 4x4 WebP atlas with embedded alpha',()=>{
  assert.equal(sprite.toString('ascii',0,4),'RIFF');
  assert.equal(sprite.toString('ascii',8,12),'WEBP');
  assert.equal(sprite.toString('ascii',12,16),'VP8X');
  assert.ok(sprite[20]&0x10,'VP8X alpha flag must be set');
  assert.equal(sprite.readUIntLE(24,3)+1,768);
  assert.equal(sprite.readUIntLE(27,3)+1,768);
  assert.ok(sprite.includes(Buffer.from('ALPH')));
  assert.match(css,/background-image:url\("\.\/assets\/chang-bird-16-sprite\.webp"\)/);
  assert.match(css,/background-size:400% 400%/);
  assert.match(css,/aspect-ratio:1/);
  assert.match(css,/filter:url\(#chang-bird-alpha\)/);
  assert.match(app,/<feFuncA type="linear" slope="1\.2" intercept="-0\.2"/);
  assert.doesNotMatch(css,/mix-blend-mode/);
});

test('Chang•Bird visits all 16 rendered poses in a timed 4.455-second loop',()=>{
  const steps=[[0,1000],[1,105],[2,105],[3,115],[4,140],[5,100],[6,110],[4,120],[6,120],[7,110],[8,115],[9,240],[10,125],[11,100],[12,150],[13,650],[14,150],[15,900]];
  assert.equal(new Set(steps.map(([frame])=>frame)).size,16);
  const animation=css.split('@keyframes ai-assist-frames{')[1].split('@keyframes ai-assist-motion')[0];
  const frames=[...animation.matchAll(/([\d.]+)%\{background-position:([\d.]+)% ([\d.]+)%\}/g)];
  assert.equal(frames.length,steps.length+1);
  let elapsed=0;
  steps.forEach(([frame,duration],i)=>{
    const [,percentage,x,y]=frames[i];
    assert.ok(Math.abs(Number(percentage)-100*elapsed/4455)<.0001);
    assert.ok(Math.abs(Number(x)-frame%4*100/3)<.0001);
    assert.ok(Math.abs(Number(y)-Math.floor(frame/4)*100/3)<.0001);
    elapsed+=duration;
  });
  assert.equal(elapsed,4455);
  assert.deepEqual(frames.at(-1).slice(1),['100','0.0000','0.0000']);
  assert.match(css,/ai-assist-frames 4\.455s steps\(1,end\) infinite/);
  assert.match(css,/ai-assist-motion 4\.455s ease-in-out infinite/);
  assert.doesNotMatch(css,/DURATION/);
});

test('Chang•Bird stays beside Save Draft with smooth multi-pose interaction, reduced motion and accessible menu',()=>{
  const menu=app.slice(app.indexOf('function aiAssistMenu(){'),app.indexOf('function workflowRibbon(){'));
  assert.match(menu,/<details class="ai-assist" data-ai-assist>/);
  assert.match(menu,/<summary class="ai-assist-trigger" aria-label="Chang•Bird"/);
  assert.match(menu,/<span class="ai-mascot" aria-hidden="true"><span class="ai-mascot-sprite">/);
  assert.match(menu,/<strong>Chang•Bird<\/strong>/);
  assert.match(menu,/Google Chat/);
  assert.match(menu,/Gmail/);
  assert.doesNotMatch(menu,/setTimeout|setInterval/);
  const hover=css.split('@keyframes ai-assist-hover{')[1].split('@keyframes ai-assist-hover-motion')[0];
  assert.equal([...hover.matchAll(/background-position:/g)].length,5);
  assert.match(css,/:hover .ai-mascot-sprite.*:focus-visible .ai-mascot-sprite\{animation:ai-assist-hover \.44s steps\(1,end\) forwards/);
  assert.match(css,/ai-assist-hover-motion \.44s ease-in-out forwards/);
  assert.match(css,/:active .ai-mascot-sprite\{background-position:33\.3333% 100%;animation:none\}/);
  assert.match(css,/data-assist-return.*animation:ai-assist-land \.24s steps\(1,end\)/);
  assert.match(app,/addEventListener\('pointerout'/);
  assert.match(css,/\[open\] .ai-mascot-sprite\{animation:ai-assist-greet/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\).*animation:none!important/);
  assert.match(css,/\.ai-assist-trigger\{[^}]*width:82px;height:82px/);
  assert.match(css,/@media\(max-width:700px\)\{\.ai-assist-trigger\{width:54px;height:54px\}/);
  assert.match(html,/ai-assist\.css\?v=20261215-chang-bird/);
  assert.match(html,/app\.js\?v=20261215-chang-bird/);
});
