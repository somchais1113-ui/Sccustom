import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CHANG_BIRD_NAME,CHANG_BIRD_GREETINGS,nextChangBirdGreeting,artworkGuidance,conversionGuidance,mascotMarkup} from '../chang-bird.js';

const css=readFileSync(new URL('../ai-assist.css',import.meta.url),'utf8');
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const converter=readFileSync(new URL('../converter-ui.js',import.meta.url),'utf8');
const sprite=readFileSync(new URL('../assets/chang-bird-30-sprite.webp',import.meta.url));
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');

test('Chang•Bird uses a 6x5 WebP atlas with square frames and embedded alpha',()=>{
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
  assert.match(mascotMarkup(),/<feFuncA type="linear" slope="1\.2" intercept="-0\.2"/);
  assert.doesNotMatch(css,/mix-blend-mode/);
});

test('Chang•Bird visits all 30 real cells in the 4.357-second sequence',()=>{
  const animation=css.split('@keyframes ai-assist-frames{')[1].split('@keyframes ai-assist-motion')[0];
  const frames=[...animation.matchAll(/([\d.]+)%\{background-position:([\d.]+)% ([\d.]+)%\}/g)];
  assert.equal(frames.length,31);
  let previous=-1;
  frames.slice(0,30).forEach(([,percentage,x,y],i)=>{
    assert.ok(Number(percentage)>previous);
    assert.ok(Math.abs(Number(x)-i%6*20)<.00001);
    assert.equal(Number(y),Math.floor(i/6)*25);
    previous=Number(percentage);
  });
  assert.deepEqual(frames.at(-1).slice(1).map(Number),[100,0,0]);
  assert.match(css,/ai-assist-frames 4\.357s steps\(1,end\) infinite/);
  assert.match(css,/ai-assist-motion 4\.357s ease-in-out infinite/);
});

test('Chang•Bird stays beside Save Draft, preserves the menu, and moves speech outside it',()=>{
  const menu=app.slice(app.indexOf('function aiAssistMenu(){'),app.indexOf('function currentBirdGuide('));
  assert.match(menu,/<details class="ai-assist" data-ai-assist>/);
  assert.ok(menu.includes('aria-label="${e(CHANG_BIRD_NAME)}"'));
  assert.match(mascotMarkup(),/<span class="ai-mascot" aria-hidden="true"><span class="ai-mascot-sprite">/);
  assert.match(menu,/Google Chat/);
  assert.match(menu,/Gmail/);
  assert.doesNotMatch(menu,/data-chang-bird-tip|data-chang-bird-speech|setTimeout|setInterval/);
  assert.match(app,/\$\{birdGuideMarkup\(j\)\}\s*<div class="ribbon-actions"/);
  const inline=app.slice(app.indexOf("function birdGuideMarkup"),app.indexOf("function refreshBirdGuide"));
  assert.match(inline,/<span id="chang-bird-tip"[^>]*>[^<]*<\/span>[\s\S]*\$\{aiAssistMenu\(\)\}/);
  assert.match(app,/data-chang-bird-tip role="status" aria-live="polite" aria-atomic="true"/);
  assert.match(app,/app\.querySelector\?\.\('\[data-chang-bird-tip\]'\)/);
  assert.match(app,/if\(!menu\.open\)\{refreshBirdGuide\(\);return;\}/);
  assert.match(app,/refreshBirdGuide\(\)/);
  assert.doesNotMatch(css,/\.chang-bird-guide::before|\.chang-bird-converter-copy::before/);
  assert.match(css,/\.chang-bird-guide\{[^}]*background:none;border:0;padding:0;box-shadow:none/);
  assert.match(css,/\.chang-bird-inline\{grid-column:1\/-1;grid-row:2/);
  const hover=css.split('@keyframes ai-assist-hover{')[1].split('@keyframes ai-assist-hover-motion')[0];
  assert.equal([...hover.matchAll(/background-position:/g)].length,9);
  assert.match(css,/:hover .ai-mascot-sprite.*:focus-visible .ai-mascot-sprite\{animation:ai-assist-hover \.555s steps\(1,end\) forwards/);
  assert.match(css,/data-assist-return.*animation:ai-assist-land \.29s steps\(1,end\)/);
  assert.match(app,/addEventListener\('pointerout'/);
  assert.match(css,/\[open\] .ai-mascot-sprite\{animation:ai-assist-greet/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\).*animation:none!important/);
  assert.match(css,/\.ai-assist-trigger\{[^}]*width:86px;height:86px/);
  assert.match(css,/@media\(max-width:700px\)\{\.ai-assist-trigger\{width:54px;height:54px\}/);
  assert.match(html,/ai-assist\.css\?v=20261216-bird-30-inline/);
  assert.match(html,/app\.js\?v=20261225-executive-integration/);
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

test('Converter banner preserves actual file states and layers animated Chang•Bird over the clean art',()=>{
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
  assert.match(converter,/converter-banner-visual[\s\S]*assets\/converter-banner-bg\.webp[\s\S]*data-converter-guide-text/);
  assert.match(converter,/converter-banner-mascot[\s\S]*mascotMarkup\('chang-bird-converter-alpha'\)/);
  assert.ok(readFileSync(new URL('../assets/converter-banner-bg.webp',import.meta.url)).subarray(0,4).equals(Buffer.from('RIFF')));
  assert.match(css,/\.chang-bird-converter-copy\{[^}]*background:none;border:0/);
  assert.match(converter,/drawGuide\(\);/);
  assert.match(converter,/data-converter-guide-text role="status" aria-live="polite"/);
  const bannerCss=readFileSync(new URL('../converter-banner.css',import.meta.url),'utf8');
  assert.match(bannerCss,/converter-banner-visual\{[^}]*overflow:hidden/);
  assert.match(bannerCss,/\.chang-bird-converter-steps li\[data-state="current"\]/);
  assert.match(bannerCss,/\.converter-banner-mascot\{[\s\S]*?z-index:5/);
  assert.match(bannerCss,/\.chang-bird-converter-steps\{[\s\S]*?z-index:2/);
  assert.match(bannerCss,/\.converter-banner-mascot \.ai-mascot-sprite\{[\s\S]*?ai-assist-frames 4\.357s steps\(1,end\) infinite/);
  assert.match(bannerCss,/@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css,/\.chang-bird-converter-steps li\[data-state="current"\]/);
});

test('Workflow and converter guidance stays short in Thai and English',()=>{
  const base={hasProduct:true,customer:'ACME',representative:'Sales',lengthKnown:true,selectedColours:3};
  const cases=[{}, {pendingBrand:'Quantum'}, {stage:1,customer:''}, {stage:1,lengthKnown:false}, {stage:1}, {stage:3,uploading:true}, {stage:3,issues:[{code:'artwork',level:'block'}]}, {stage:3,issues:[{code:'artwork',level:'warn'}]}, {stage:3,edgeRisk:true}, {stage:3,smallArtwork:true}, {stage:3}, {stage:2,selectedColours:0}, {stage:2,inkReview:true}, {stage:2}, {stage:4,issues:[{code:'artwork',level:'block'}]}, {stage:4,issues:[{code:'variants',level:'block'}]}, {stage:4,issues:[{code:'artwork',level:'warn'}]}, {stage:4,customer:''}, {stage:4,issues:[{code:'vector',level:'warn'}]}, {stage:4,issues:[{code:'inks',level:'warn'}]}, {stage:4,saveFailed:true}, {stage:4}];
  for(const lang of ['th','en']){
    for(const state of cases)assert.ok([...artworkGuidance({...base,...state},lang).text].length<=52);
    for(const state of [{},{rejected:true},{total:12},{total:12,checked:true},{total:12,busy:true},{total:12,ready:12},{total:12,errors:12}])assert.ok([...conversionGuidance(state,lang).text].length<=52);
  }
});

test('Mascot has no tinted background in editor or converter, including hover and open',()=>{
  assert.match(css,/\.ai-assist-trigger\{[^}]*background:transparent/);
  assert.match(css,/\.ai-assist-trigger:hover,\.ai-assist\[open\] \.ai-assist-trigger\{background:transparent\}/);
  assert.match(css,/\.chang-bird-converter-mascot\{[^}]*background:transparent/);
  assert.doesNotMatch(css,/background:#e61a340[8a]/);
});

test('Converter uses a higher-resolution transparent atlas without enlarging small editor asset',()=>{
  const hd=readFileSync(new URL('../assets/chang-bird-30-sprite-hd.webp',import.meta.url));
  assert.equal(hd.toString('ascii',0,4),'RIFF');
  assert.equal(hd.toString('ascii',8,12),'WEBP');
  assert.equal(hd.toString('ascii',12,16),'VP8X');
  assert.ok(hd[20]&0x10);
  assert.equal(hd.readUIntLE(24,3)+1,1500);
  assert.equal(hd.readUIntLE(27,3)+1,1250);
  assert.ok(hd.includes(Buffer.from('ALPH')));
  assert.ok(hd.length<800*1024,'HD sprite should stay below 800 KiB');
  const bannerCss=readFileSync(new URL('../converter-banner.css',import.meta.url),'utf8');
  const selector='.converter-page .converter-banner-mascot .ai-mascot-sprite{';
  const rule=bannerCss.split(selector)[1].split('}')[0];
  assert.ok(rule.includes('background-image:url("./assets/chang-bird-30-sprite-hd.webp?v=20261221-bird-hd")'));
  assert.match(rule,/ai-assist-frames 4\.357s steps\(1,end\) infinite/);
  assert.doesNotMatch(css,/chang-bird-30-sprite-hd/);
  assert.ok(html.includes('converter-banner.css?v=20261216-converter-banner-live-hd'));
});
