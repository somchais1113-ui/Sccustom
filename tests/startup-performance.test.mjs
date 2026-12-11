import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const index=read('index.html'),admin=read('admin.html'),app=read('app.js');
test('SC CUSTOM identity is used by favicon and optimized startup lockup',()=>{
  for(const html of [index,admin]) assert.match(html,/rel="icon"[^>]*sc-custom-favicon\.png/);
  assert.match(index,/sc-custom-lockup-512\.webp/);
  assert.match(app,/sc-custom-lockup-512\.webp/);
  assert(readFileSync(new URL('../assets/sc-custom-favicon.png',import.meta.url)).length<20000);
  assert(readFileSync(new URL('../assets/sc-custom-lockup-512.webp',import.meta.url)).length<50000);
});
test('startup reveals workspace before optional assets and avoids forced waiting',()=>{
  assert(app.indexOf("classList.add('startup-ready')")<app.indexOf('await brandLogos.initialize'));
  assert.doesNotMatch(app,/1120-elapsed|startup-exit-delay/);
  assert.match(index,/media="print" onload="this.media='all'"/);
  assert.match(index,/onerror="showStartupFailure\(\)"/);
  assert.match(index,/setTimeout\(showStartupFailure,8000\)/);
});
