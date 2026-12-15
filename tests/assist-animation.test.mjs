import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const css=readFileSync(new URL('../ai-assist.css',import.meta.url),'utf8');
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const sprite=readFileSync(new URL('../assets/sc-mascot-sprite.png',import.meta.url));
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');

test('red mascot sprite is a transparent PNG with six equally sized cells',()=>{
  assert.equal(sprite.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(sprite.toString('ascii',12,16),'IHDR');
  assert.equal(sprite.readUInt32BE(16),672);
  assert.equal(sprite.readUInt32BE(20),448);
  assert.equal(sprite[25],6);
  assert.match(css,/background-image:url\("\.\/assets\/sc-mascot-sprite\.png"\)/);
  assert.match(css,/background-size:300% 200%/);
});

test('mascot frame timing matches the supplied 6.18-second sequence',()=>{
  const steps=[[0,1800],[2,70],[3,140],[4,70],[5,160],[0,1400],[1,900],[0,1100],[2,70],[3,260],[4,70],[5,140]];
  const animation=css.split('@keyframes ai-assist-frames{')[1].split('@keyframes ai-assist-breathe')[0];
  const frames=[...animation.matchAll(/([\d.]+)%\{background-position:(\d+)% (\d+)%\}/g)];
  assert.equal(frames.length,steps.length+1);
  let elapsed=0;
  steps.forEach(([frame,duration],i)=>{
    const [,percentage,x,y]=frames[i];
    assert.ok(Math.abs(Number(percentage)-100*elapsed/6180)<.0001);
    assert.equal(Number(x),frame%3*50);
    assert.equal(Number(y),Math.floor(frame/3)*100);
    elapsed+=duration;
  });
  assert.equal(elapsed,6180);
  assert.deepEqual(frames.at(-1).slice(1),['100','0','0']);
  assert.match(css,/ai-assist-frames 6\.18s steps\(1,end\) infinite/);
});

test('Assist remains a native accessible menu with responsive CSS and no playback timers',()=>{
  const menu=app.slice(app.indexOf('function aiAssistMenu(){'),app.indexOf('function workflowRibbon(){'));
  assert.match(menu,/<details class="ai-assist" data-ai-assist>/);
  assert.match(menu,/<summary class="ai-assist-trigger" aria-label="AI Assist"/);
  assert.match(menu,/<span class="ai-mascot" aria-hidden="true"><span class="ai-mascot-sprite">/);
  assert.doesNotMatch(menu,/setTimeout|setInterval/);
  assert.match(css,/:hover .ai-mascot-sprite.*:focus-visible .ai-mascot-sprite\{background-position:50% 0%/);
  assert.match(css,/:active .ai-mascot-sprite\{background-position:0% 100%;animation:none\}/);
  assert.match(css,/\[open\] .ai-mascot-sprite\{animation:ai-assist-greet/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\).*animation:none!important/);
  assert.match(css,/@media\(max-width:700px\)\{\.ai-assist-trigger\{width:44px;height:44px\}/);
  assert.match(html,/ai-assist\.css\?v=20261215-animated-assist/);
  assert.match(html,/app\.js\?v=20261215-animated-assist/);
});
