import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CHANG_BIRD_NAME,CHANG_BIRD_GREETINGS,nextChangBirdGreeting,artworkGuidance,conversionGuidance,mascotMarkup} from '../chang-bird.js';

const css=readFileSync(new URL('../ai-assist.css',import.meta.url),'utf8');
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const converter=readFileSync(new URL('../converter-ui.js',import.meta.url),'utf8');
const sprite=readFileSync(new URL('../assets/chang-bird-50-sprite.webp',import.meta.url));
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');

test('Chang•Bird uses a 10x5 WebP atlas with square frames and embedded alpha',()=>{
  assert.equal(sprite.toString('ascii',0,4),'RIFF');
  assert.equal(sprite.toString('ascii',8,12),'WEBP');
  assert.equal(sprite.toString('ascii',12,16),'VP8X');
  assert.ok(sprite[20]&0x10,'VP8X alpha flag must be set');
  assert.equal(sprite.readUIntLE(24,3)+1,1600);
  assert.equal(sprite.readUIntLE(27,3)+1,800);
  assert.ok(sprite.includes(Buffer.from('ALPH')));
  assert.match(css,/background-image:url\("\.\/assets\/chang-bird-50-sprite\.webp"\)/);
  assert.match(css,/background-size:1000% 500%/);
  assert.match(css,/aspect-ratio:1/);
  assert.match(css,/filter:url\(#chang-bird-alpha\)/);
  assert.match(mascotMarkup(),/<feFuncA type="linear" slope="1\.2" intercept="-0\.2"/);
  assert.doesNotMatch(css,/mix-blend-mode/);
});

test('Chang•Bird visits all 50 real cells in the 4.595-second sequence',()=>{
  const animation=css.split('@keyframes ai-assist-frames{')[1].split('@keyframes ai-assist-motion')[0];
  const frames=[...animation.matchAll(/([\d.]+)%\{background-position:([\d.]+)% ([\d.]+)%\}/g)];
  assert.equal(frames.length,51);
  let previous=-1;
  frames.slice(0,50).forEach(([,percentage,x,y],i)=>{
    assert.ok(Number(percentage)>previous);
    assert.ok(Math.abs(Number(x)-i%10*100/9)<.00001);
    assert.equal(Number(y),Math.floor(i/10)*25);
    previous=Number(percentage);
  });
  assert.deepEqual(frames.at(-1).slice(1).map(Number),[100,0,0]);
  assert.match(css,/ai-assist-frames 4\.595s steps\(1,end\) infinite/);
  assert.match(css,/ai-assist-motion 4\.595s ease-in-out infinite/);
});

test('Chang•Bird stays beside Save Draft, preserves the menu, and moves speech outside it',()=>{
  const menu=app.slice(app.indexOf('function aiAssistMenu(){'),app.indexOf('function currentBirdGuide('));
  assert.match(menu,/<details class="ai-assist" data-ai-assist>/);
  assert.ok(menu.includes('aria-label="${e(CHANG_BIRD_NAME)}"'));
  assert.match(mascotMarkup(),/<span class="ai-mascot" aria-hidden="true"><span class="ai-mascot-sprite">/);
  assert.match(menu,/Google Chat/);
  assert.match(menu,/Gmail/);
  assert.doesNotMatch(menu,/data-chang-bird-tip|data-chang-bird-speech|setTimeout|setInterval/);
  assert.match(app,/\$\{birdGuideMarkup\(j\)\}\s*<nav class="workflow-tabs"/);
  assert.match(app,/data-chang-bird-tip role="status" aria-live="polite" aria-atomic="true"/);
  assert.match(app,/app\.querySelector\?\.\('\[data-chang-bird-greeting\]'\)/);
  assert.match(app,/refreshBirdGuide\(\)/);
  assert.match(css,/\.chang-bird-guide::before/);
  const hover=css.split('@keyframes ai-assist-hover{')[1].split('@keyframes ai-assist-hover-motion')[0];
  assert.equal([...hover.matchAll(/background-position:/g)].length,12);
  assert.match(css,/:hover .ai-mascot-sprite.*:focus-visible .ai-mascot-sprite\{animation:ai-assist-hover 0\.6s steps\(1,end\) forwards/);
  assert.match(css,/data-assist-return.*animation:ai-assist-land 0\.52s steps\(1,end\)/);
  assert.match(app,/addEventListener\('pointerout'/);
  assert.match(css,/\[open\] .ai-mascot-sprite\{animation:ai-assist-greet/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\).*animation:none!important/);
  assert.match(css,/\.ai-assist-trigger\{[^}]*width:86px;height:86px/);
  assert.match(css,/@media\(max-width:700px\)\{\.ai-assist-trigger\{width:54px;height:54px\}/);
  assert.match(html,/ai-assist\.css\?v=20261215-chang-bird-50/);
  assert.match(html,/app\.js\?v=20261215-chang-bird-50/);
});

test('Four approved Thai greetings are retained and never repeat consecutively',()=>{
  assert.equal(CHANG_BIRD_NAME,'Chang•Bird (ช่างเบิร์ด)');
  assert.deepEqual(CHANG_BIRD_GREETINGS,[
    'สวัสดีครับ มาทำงานสกรีนกันเถอะ','มีอะไรให้ผมช่วยไหม 🫡','เฮงๆ รวยๆ นะคับ','ยอดปังๆ 🥳'
  ]);
  assert.match(app,/nextChangBirdGreeting\(lastChangBirdGreeting\)/);
  assert.match(app,/bubble\.textContent=CHANG_BIRD_GREETINGS\[lastChangBirdGreeting\]/);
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

test('Workflow coaching follows actual stage IDs and job state without changing the job',()=>{
  const base=Object.freeze({hasProduct:true,customer:'ACME',representative:'Sales',lengthKnown:true,selectedColours:3});
  const key=(extra)=>artworkGuidance({...base,...extra}).key;
  assert.equal(key({stage:1,pendingBrand:'Elephant'}),'product');
  assert.equal(key({stage:1,customer:''}),'order');
  assert.equal(key({stage:1,lengthKnown:false}),'length');
  assert.equal(key({stage:1}),'order-next');
  assert.equal(key({stage:3,uploading:true}),'uploading');
  assert.equal(key({stage:3,issues:[{code:'artwork',level:'block'}]}),'artwork');
  assert.equal(key({stage:3,issues:[{code:'artwork',level:'warn'}]}),'partial');
  assert.equal(key({stage:3,edgeRisk:true}),'edge');
  assert.equal(key({stage:3,smallArtwork:true}),'small');
  assert.equal(key({stage:3}),'placement');
  assert.equal(key({stage:2,selectedColours:0}),'colours');
  assert.equal(key({stage:2,inkReview:true}),'inks');
  assert.equal(key({stage:2}),'colours-next');
  assert.equal(key({stage:4,issues:[{code:'variants',level:'block'}]}),'review-colours');
  assert.equal(key({stage:4,issues:[{code:'artwork',level:'block'}]}),'review-artwork');
  assert.equal(key({stage:4,issues:[{code:'vector',level:'warn'}]}),'review-vector');
  assert.equal(key({stage:4,customer:''}),'review-customer');
  assert.equal(key({stage:4,saveFailed:true}),'save-failed');
  assert.equal(key({stage:4}),'review-next');
  assert.match(artworkGuidance({...base,stage:2},'en').text,/3 pen colour/);
});

test('Converter helper advances through actual file states and uses the same mascot',()=>{
  const check=(state,stage,key)=>{
    const result=conversionGuidance(state);assert.equal(result.stage,stage);assert.equal(result.key,key);
  };
  check({},1,'upload');
  check({rejected:true},1,'rejected');
  check({total:1},2,'format');
  check({total:1,checked:true},3,'convert');
  check({total:2,checked:true,busy:true},3,'converting');
  check({total:2,ready:1,errors:1},3,'conversion-error');
  check({total:2,ready:2},4,'download');
  assert.match(conversionGuidance({total:3,ready:3},'en').text,/3 file\(s\) converted/);
  assert.match(converter,/\$\{converterGuideBanner\(\)\}\s*<section class="panel converter-workspace"/);
  assert.match(converter,/mascotMarkup\('chang-bird-converter-alpha'\)/);
  assert.match(converter,/drawGuide\(\);/);
  assert.match(converter,/data-converter-guide-text role="status" aria-live="polite"/);
  assert.match(css,/filter:url\(#chang-bird-converter-alpha\)/);
  assert.match(css,/\.chang-bird-converter-steps li\[data-state="current"\]/);
});
