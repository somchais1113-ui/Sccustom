import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const index=read('index.html'),admin=read('admin.html'),app=read('app.js');
test('DHAS DESIGNPRO identity is used by favicon, sidebar and startup lockup',()=>{
  for(const html of [index,admin,read('hub.html')]) assert.match(html,/rel="icon"[^>]*dhas-designpro-favicon\.png/);
  assert.match(index,/dhas-designpro-logo\.webp/);
  assert.match(app,/dhas-designpro-logo\.webp/);
  assert.match(read('folder-studio.js'),/dhas-designpro-logo\.webp/);
  for (const source of [index,admin,read('hub.html'),app,read('folder-studio.js')]) assert.doesNotMatch(source,/dhas-production-(?:logo|favicon)|DHAS Production/);
  assert(readFileSync(new URL('../assets/dhas-designpro-logo.webp',import.meta.url)).length<120000);
  assert(readFileSync(new URL('../assets/dhas-designpro-favicon.png',import.meta.url)).length<20000);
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

