import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../artwork-glass.css',import.meta.url),'utf8');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
function sourceBetween(start,end){
  const a=app.indexOf(start),b=app.indexOf(end,a+start.length);
  assert(a>=0 && b>a,'Expected sources for '+start);
  return app.slice(a,b);
}
const ribbon=sourceBetween('function workflowRibbon(){','function jobTop(){');
const preview=sourceBetween('function artworkPreviewDialog(){','function productStep(){');
const editor=sourceBetween('function editor(){','function dashboard(){');
const proof=sourceBetween('function proofStep(){','function bottomActions(){');
const mini=sourceBetween('function templatePreview(){','function artworkPreviewDialog(){');

test('editor removes redundant large hero and early export template but retains final proof',()=>{
  assert(!editor.includes('\${jobTop()}'));
  assert(!editor.includes('\${bottomActions()}\${templatePreview()}'));
  assert.match(editor,/review-stage/);
  assert.match(editor,/templatePreview\(\).*proofStep\(\)/);
  assert(!mini.includes('data-action="proof"'),'early quick export action cards removed');
  assert(!mini.includes('class="paper-mini"'),'blank-logo miniature removed');
});
test('sticky workflow carries job/save/preview across all editor steps',()=>{
  assert.match(ribbon,/workflow-topline/);
  assert.match(ribbon,/ribbon-job/);
  assert.match(ribbon,/ribbon-preview/);
  assert.match(ribbon,/data-action="open-preview"/);
  assert.match(ribbon,/data-action="save"/);
  assert.match(css,/\.editor-page \.workflow-ribbon\s*\{[\s\S]*?position:sticky/);
  assert.match(css,/backdrop-filter:blur\(24px\)/);
  assert.match(css,/@media\(max-width:900px\)[\s\S]*?\.editor-page \.workflow-ribbon \{top:68px/);
});
test('Preview is a focus-managed accessible dialog, not an export path',()=>{
  assert.match(preview,/role="dialog"/);
  assert.match(preview,/aria-modal="true"/);
  assert.match(preview,/reviewSheetThumbnail\(j\)/);
  assert.match(preview,/data-action="close-preview"/);
  assert(!preview.includes('data-action="prod-svg"'));
  assert.match(app,/if\(action==='open-preview'\)/);
  assert.match(app,/if\(action==='close-preview'\)/);
  assert.match(app,/if\(artworkPreviewOpen\)\{\s*if\(ev.key==='Escape'\)/);
  assert.match(app,/if\(ev.key==='Tab'\)/);
  assert.match(app,/data-artwork-preview-overlay/);
});
test('direct production and draft actions are present',()=>{
  for(const action of ['draft-export','proof','prod-pdf','prod-svg','prod-zip']){
    assert(proof.includes('data-action="'+action+'"'),action+' is still present');
  }
  assert.match(proof,/canExportProduction\(j\)/);
  assert.doesNotMatch(proof,/documentGate|รอยืนยันสเปกโรงงาน|รอยืนยันสเปกพิมพ์/);
  for(const kind of ['draft-pdf','draft-png','proof','spec','svg','zip']){
    assert.match(proof,new RegExp('export-card--'+kind));
    assert.match(css,new RegExp('export-card--'+kind));
  }
});
test('new stylesheet is linked after all previous theme styles',()=>{
  assert(html.indexOf('artwork-glass.css')>html.indexOf('premium-static.css'));
  assert.match(css,/html\[data-theme="dark"\] \.editor-page \.workflow-ribbon/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});

test('compact review removes mandatory approval checks and grants preview the larger column',()=>{
  assert.match(proof,/review-metrics/);
  assert.match(proof,/compact-checks/);
  assert.doesNotMatch(proof,/data-ack=""1"/);
  assert.doesNotMatch(proof,/data-approved=""1"/);
  assert.match(proof,/preflight\(j\)/);
  assert.match(css,/grid-template-columns:minmax\(0,1fr\) clamp\(320px,32%,420px\)/);
  assert.match(app,/data-action="admin-portal"/);
  assert.match(app,/window\.location\.assign\('\.\/admin\.html'\)/);
});

test('AI Assist menu is beside Save Draft and production profile notice is suppressed only in the checklist',()=>{
  assert.match(ribbon,/\$\{birdGuideMarkup\(j\)\}\s*<div class="ribbon-actions">[\s\S]*?<button[^>]+ribbon-save/);
  const guide=sourceBetween("function birdGuideMarkup(j){","function refreshBirdGuide(){");
  assert.match(guide,/class="chang-bird-inline"[\s\S]*?data-chang-bird-tip[\s\S]*?\$\{aiAssistMenu\(\)\}/);
  assert.match(app,/<details class="ai-assist" data-ai-assist>/);
  assert.match(app,/Google Chat/);assert.match(app,/Gmail/);
  assert.match(proof,/issues.filter\(i=>i.level==='block'\)/);
  assert.match(proof,/ready=canExportProduction\(j\)/);
  assert.match(html,/ai-assist.css/);
});
