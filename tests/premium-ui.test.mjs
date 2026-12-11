import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('page transitions and old navigation bounce are removed rather than just delayed',()=>{
  const theme=read('dhas-theme.css'),workspace=read('modern-workspace.css');
  const premium=read('premium-static.css'),polish=read('dhas-ux-polish.css');
  assert.doesNotMatch(theme,/dhas-workspace-in|dhas-tab-enter|dhas-pop/);
  assert.doesNotMatch(theme,/transform:translateX\(3px\)/);
  assert.doesNotMatch(workspace,/transform:translateY\(-1px\)/);
  assert.doesNotMatch(polish,/transform:translateY\(-2px\)/);
  assert.match(premium,/\.editor-page,\.content-page,\.workflow-tab,\.topbar \.topnav button\.nav-active svg\s*\{\s*animation:none!important/);
  assert.match(premium,/\.topbar,html\[data-theme="dark"\] \.topbar/);
  assert.match(premium,/#f32839 0%,#d70e2b 48%,#9e1027 100%/);
});

test('workflow keeps the last-step live document preview without duplicate export areas or repeated brand advice',()=>{
  const app=read('app.js');
  assert.match(app,/reviewSheetThumbnail\(j,brand\)/);
  assert.doesNotMatch(app,/const quickExports=|class="paper-mini"/);
  assert.doesNotMatch(app,/template-next-step|template-brand-status|data-action="focus-brand"/);
  assert.match(app,/review-stage/);
  assert.match(app,/\$\{templatePreview\(\)\}\$\{proofStep\(\)\}/);
});
