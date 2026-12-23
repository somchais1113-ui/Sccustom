import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const index=read('index.html'),admin=read('admin.html'),app=read('app.js');
test('DHAS Production identity is used by favicon, sidebar and startup lockup',()=>{
  for(const html of [index,admin,read('hub.html')]) assert.match(html,/rel="icon"[^>]*dhas-production-favicon\.png/);
  assert.match(index,/dhas-production-logo\.webp/);
  assert.match(app,/dhas-production-logo\.webp/);
  assert(readFileSync(new URL('../assets/dhas-production-logo.webp',import.meta.url)).length<120000);
  assert(readFileSync(new URL('../assets/dhas-production-favicon.png',import.meta.url)).length<20000);
  assert.match(index,/startup-logo\{display:block;width:min\(150px/);
  assert.match(read('dhas-entry.css'),/min-width:1161px[\s\S]*?--app-rail:286px[\s\S]*?white-space:nowrap/);
});
test('startup renders before optional assets and caps the remaining animation wait',()=>{
  assert(app.indexOf("classList.add('startup-ready')")<app.indexOf('await brandLogos.initialize'));
  assert.match(app,/landingDurationMs=1400/);
  assert.match(index,/performance\.mark\('sccustom-splash-start'\)/);
  assert.match(index,/media="print" onload="this.media='all'"/);
  assert.match(index,/onerror="showStartupFailure\(\)"/);
  assert.match(index,/setTimeout\(showStartupFailure,8000\)/);
});

