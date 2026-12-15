import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const css=readFileSync(new URL('../ai-assist.css',import.meta.url),'utf8');
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const sprite=readFileSync(new URL('../assets/sc-mascot-3d-sprite.webp',import.meta.url));
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');

test('the supplied 3D mascot uses a 4x2 WebP sprite with 8:9 cells',()=>{
  assert.equal(sprite.toString('ascii',0,4),'RIFF');
  assert.equal(sprite.toString('ascii',8,12),'WEBP');
  assert.equal(sprite.toString('ascii',12,16),'VP8 ');
  // Lossy WebP VP8 keyframe dimensions.
  assert.equal(sprite.subarray(23,26).toString('hex'),'9d012a');
  assert.equal(sprite.readUInt16LE(26)&0x3fff,960);
  assert.equal(sprite.readUInt16LE(28)&0x3fff,540);
  assert.match(css,/background-image:url\("\.\/assets\/sc-mascot-3d-sprite\.webp"\)/);
  assert.match(css,/background-size:400% 200%/);
  assert.match(css,/aspect-ratio:8\/9/);
});

test('mascot frame timing matches the supplied 4.6-second sequence',()=>{
  const steps=[[0,1200],[1,180],[2,320],[1,160],[2,320],[3,450],[4,240],[5,650],[6,180],[7,900]];
  const animation=css.split('@keyframes ai-assist-frames{')[1].split('@keyframes ai-assist-breathe')[0];
  const frames=[...animation.matchAll(/([\d.]+)%\{background-position:([\d.]+)% ([\d.]+)%\}/g)];
  assert.equal(frames.length,steps.length+1);
  let elapsed=0;
  steps.forEach(([frame,duration],i)=>{
    const [,percentage,x,y]=frames[i];
    assert.ok(Math.abs(Number(percentage)-100*elapsed/4600)<.0001);
    assert.ok(Math.abs(Number(x)-frame%4*100/3)<.0001);
    assert.equal(Number(y),Math.floor(frame/4)*100);
    elapsed+=duration;
  });
  assert.equal(elapsed,4600);
  assert.deepEqual(frames.at(-1).slice(1),['100','0','0']);
  assert.match(css,/ai-assist-frames 4\.6s steps\(1,end\) infinite/);
  assert.match(css,/ai-assist-breathe 2\.8s ease-in-out infinite/);
});

test('AI Assisted remains a native menu with interactive 3D poses and responsive sizing',()=>{
  const menu=app.slice(app.indexOf('function aiAssistMenu(){'),app.indexOf('function workflowRibbon(){'));
  assert.match(menu,/<details class="ai-assist" data-ai-assist>/);
  assert.match(menu,/<summary class="ai-assist-trigger" aria-label="AI Assisted"/);
  assert.match(menu,/<span class="ai-mascot" aria-hidden="true"><span class="ai-mascot-sprite">/);
  assert.match(menu,/<strong>AI Assisted<\/strong>/);
  assert.match(menu,/Google Chat/);
  assert.match(menu,/Gmail/);
  assert.doesNotMatch(menu,/setTimeout|setInterval/);
  assert.match(css,/@keyframes ai-assist-hover\{0%\{background-position:0% 100%\}100%\{background-position:33\.3333% 100%\}/);
  assert.match(css,/:hover .ai-mascot-sprite.*:focus-visible .ai-mascot-sprite\{animation:ai-assist-hover \.18s steps\(1,end\) forwards/);
  assert.match(css,/:active .ai-mascot-sprite\{background-position:33\.3333% 100%;animation:none\}/);
  assert.match(css,/data-assist-return.*animation:ai-assist-land \.16s steps\(1,end\)/);
  assert.match(app,/addEventListener\('pointerout'/);
  assert.match(app,/setAttribute\('data-assist-return',''\)/);
  assert.match(css,/\[open\] .ai-mascot-sprite\{animation:ai-assist-greet/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\).*animation:none!important/);
  assert.match(css,/\.ai-assist-trigger\{[^}]*width:72px;height:81px/);
  assert.match(css,/@media\(max-width:700px\)\{\.ai-assist-trigger\{width:48px;height:54px\}/);
  assert.match(html,/ai-assist\.css\?v=20261215-3d-ai-assisted/);
  assert.match(html,/app\.js\?v=20261215-3d-ai-assisted/);
});
