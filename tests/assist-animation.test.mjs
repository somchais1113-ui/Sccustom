import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CHANG_BIRD_NAME,CHANG_BIRD_GREETINGS,nextChangBirdGreeting} from '../chang-bird.js';

const css=readFileSync(new URL('../ai-assist.css',import.meta.url),'utf8');
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const sprite=readFileSync(new URL('../assets/chang-bird-30-sprite.webp',import.meta.url));
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');

test('Chang•Bird has a 6x5 WebP atlas with square frames and embedded alpha',()=>{
  assert.equal(sprite.toString('ascii',0,4),'RIFF');
  assert.equal(sprite.toString('ascii',8,12),'WEBP');
  assert.equal(sprite.toString('ascii',12,16),'VP8X');
  assert.ok(sprite[20]&0x10,'VP8X alpha flag must be set');
  assert.equal(sprite.readUIntLE(24,3)+1,960);
  assert.equal(sprite.readUIntLE(27,3)+1,800);
  assert.ok(sprite.includes(Buffer.from('ALPH')));
  assert.match(css,/background-image:url\("\.\/assets\/chang-bird-30-sprite\.webp"\)/);
  assert.match(css,/background-size:600% 500%/);
  assert.match(css,/aspect-ratio:1/);
  assert.match(css,/filter:url\(#chang-bird-alpha\)/);
  assert.match(app,/<feFuncA type="linear" slope="1\.2" intercept="-0\.2"/);
  assert.doesNotMatch(css,/mix-blend-mode/);
});

test('Chang•Bird visits all 30 rendered poses in a timed 4.357-second loop',()=>{
  const durations=[900,68,68,68,68,85,90,75,65,110,65,95,80,70,80,150,80,95,75,75,85,100,450,110,75,75,75,90,85,750];
  const animation=css.split('@keyframes ai-assist-frames{')[1].split('@keyframes ai-assist-motion')[0];
  const frames=[...animation.matchAll(/([\d.]+)%\{background-position:([\d.]+)% ([\d.]+)%\}/g)];
  assert.equal(frames.length,31);
  let elapsed=0;
  durations.forEach((duration,i)=>{
    const [,percentage,x,y]=frames[i];
    assert.ok(Math.abs(Number(percentage)-100*elapsed/4357)<.0001);
    assert.equal(Number(x),i%6*20);
    assert.equal(Number(y),Math.floor(i/6)*25);
    elapsed+=duration;
  });
  assert.equal(elapsed,4357);
  assert.deepEqual(frames.at(-1).slice(1).map(Number),[100,0,0]);
  assert.match(css,/ai-assist-frames 4\.357s steps\(1,end\) infinite/);
  assert.match(css,/ai-assist-motion 4\.357s ease-in-out infinite/);
  assert.doesNotMatch(css,/DURATION/);
});

test('Chang•Bird stays beside Save Draft with multi-pose interaction, reduced motion and accessible menu',()=>{
  const menu=app.slice(app.indexOf('function aiAssistMenu(){'),app.indexOf('function workflowRibbon(){'));
  assert.match(menu,/<details class="ai-assist" data-ai-assist>/);
  assert.ok(menu.includes('aria-label="${e(CHANG_BIRD_NAME)}"'));
  assert.match(menu,/<span class="ai-mascot" aria-hidden="true"><span class="ai-mascot-sprite">/);
  assert.ok(menu.includes('<strong>${e(CHANG_BIRD_NAME)}</strong>'));
  assert.match(menu,/Google Chat/);
  assert.match(menu,/Gmail/);
  assert.doesNotMatch(menu,/setTimeout|setInterval/);
  const hover=css.split('@keyframes ai-assist-hover{')[1].split('@keyframes ai-assist-hover-motion')[0];
  assert.equal([...hover.matchAll(/background-position:/g)].length,9);
  assert.match(css,/:hover .ai-mascot-sprite.*:focus-visible .ai-mascot-sprite\{animation:ai-assist-hover \.555s steps\(1,end\) forwards/);
  assert.match(css,/ai-assist-hover-motion \.555s ease-in-out forwards/);
  assert.match(css,/:active .ai-mascot-sprite\{background-position:80% 75%;animation:none\}/);
  assert.match(css,/data-assist-return.*animation:ai-assist-land \.29s steps\(1,end\)/);
  assert.match(app,/addEventListener\('pointerout'/);
  assert.match(css,/\[open\] .ai-mascot-sprite\{animation:ai-assist-greet/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\).*animation:none!important/);
  assert.match(css,/\.ai-assist-trigger\{[^}]*width:86px;height:86px/);
  assert.match(css,/@media\(max-width:700px\)\{\.ai-assist-trigger\{width:54px;height:54px\}/);
  assert.match(html,/ai-assist\.css\?v=20261215-chang-bird-30/);
  assert.match(html,/app\.js\?v=20261215-chang-bird-30/);
});

test('Thai greeting bubbles use the four approved phrases and never repeat consecutively',()=>{
  assert.equal(CHANG_BIRD_NAME,'Chang•Bird (ช่างเบิร์ด)');
  assert.deepEqual(CHANG_BIRD_GREETINGS,[
    'สวัสดีครับ มาทำงานสกรีนกันเถอะ','มีอะไรให้ผมช่วยไหม 🫡','เฮงๆ รวยๆ นะคับ','ยอดปังๆ 🥳'
  ]);
  assert.match(app,/data-chang-bird-speech role="status" aria-live="polite" aria-atomic="true"/);
  assert.match(app,/nextChangBirdGreeting\(lastChangBirdGreeting\)/);
  assert.match(app,/bubble\.textContent=CHANG_BIRD_GREETINGS\[lastChangBirdGreeting\]/);
  assert.match(css,/\.ai-assist-speech::before/);
  assert.match(css,/html\[data-theme="dark"\] \.ai-assist-speech/);
  assert.equal(nextChangBirdGreeting(-1,0),0);
  assert.equal(nextChangBirdGreeting(-1,1),3);
  for(let prev=-1;prev<4;prev++){
    for(const random of [0,.1,.3,.49,.75,.999,1,NaN]){
      const next=nextChangBirdGreeting(prev,random);
      assert.notEqual(next,prev);
      assert.ok(Number.isInteger(next)&&next>=0&&next<4);
    }
  }
});
