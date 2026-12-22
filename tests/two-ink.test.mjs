import test from 'node:test';
import assert from 'node:assert/strict';
import {newJob,initializeLogoInks,setInkCount,inkAssignmentStatus,printInkSummary,artworkNeedsContrast} from '../data.js';
import {artworkSvg,parseSafeSvg,processAiPreview} from '../vector.js';
import {preflight,canSeparateProduction,createProductionZipFile} from '../exporter.js';
import {artworkSheetPlan,customerProofMarkup} from '../artwork-sheet.js';
const asset={sourceType:'svg',name:'three.svg',vector:true,viewBox:'0 0 30 10',aspect:3,palette:['#ffffff','#e21c26','#003399'],markup:'<rect width="10" height="10" fill="#ffffff"/><rect x="10" width="10" height="10" fill="#e21c26"/><rect x="20" width="10" height="10" fill="#003399"/>'};
const job=()=>{const j=newJob();j.logo=structuredClone(asset);initializeLogoInks(j,j.logo);j.sharedInks=['white','red'];return j;};
test('three original colors can be explicitly assigned to two inks, never a third separation',()=>{
  const j=job();assert.equal(j.inkCount,2);
  assert.equal(inkAssignmentStatus(j).unassigned.length,1);
  assert.ok(preflight(j).some(i=>i.level==='block'&&i.code==='ink-mapping'));
  j.inkAssignments['logo:#003399']=1;
  assert.equal(printInkSummary(j).count,2);
  assert.equal(canSeparateProduction(j),true);
  assert.match(artworkSvg(j,'sky',0),/fill="#ffffff"/);
  assert.doesNotMatch(artworkSvg(j,'sky',0),/fill="#ce2445"/);
  assert.equal((artworkSvg(j,'sky',1).match(/fill="#ce2445"/g)||[]).length,2);
  assert.doesNotMatch(artworkSvg(j,'sky',1),/fill="#ffffff"/);
  const entries=createProductionZipFile(j).entries.map(([name])=>name);
  assert.ok(entries.some(name=>name.includes('SEPARATION-2')));
  assert.ok(entries.every(name=>!name.includes('SEPARATION-3')));
  setInkCount(j,1);assert.equal(printInkSummary(j).count,1);
  assert.equal((artworkSvg(j,'sky',0).match(/fill="#ffffff"/g)||[]).length,3);
});
test('text and logo can be assigned separately, shared or per barrel, contrast stays out of production SVG',()=>{
  const j=job();j.layoutMode='both';j.savedLogo=structuredClone(asset);
  j.logo={sourceType:'text',vector:true,text:'AB',viewBox:'0 0 8 4',aspect:2,palette:['#000000'],markup:'<path d="M0 0H8V4Z" fill="#000000"/>'};j.textArtwork={text:'AB'};
  j.inkAssignments={'logo:#ffffff':0,'logo:#e21c26':0,'logo:#003399':0,text:1};
  assert.equal(printInkSummary(j).count,2);
  assert.match(artworkSvg(j,'sky',1),/fill="#ce2445"/);
  assert.equal((artworkSvg(j,'sky',1).match(/fill="#ce2445"/g)||[]).length,1);
  assert.ok(artworkNeedsContrast(j,'sky'));
  assert.ok(artworkSheetPlan(j).focus.contrast);
  assert.match(customerProofMarkup(artworkSheetPlan(j),x=>x,x=>x),/\.art-actual\{background:#cbd0d6;/);
  assert.doesNotMatch(artworkSvg(j,'sky'),/#cbd0d6/);
  j.sameInk=false;j.variants.sky.inks=['blue','white'];
  assert.match(artworkSvg(j,'sky',1),/fill="#ffffff"/);
  assert.equal(printInkSummary(j).count,2);
});
test('AI preview cannot be passed as production artwork, legacy non-PDF AI is rejected',async()=>{
  await assert.rejects(processAiPreview(new File(['%!PS-Adobe-3.0'],'old.ai')),/PDF Compatible/);
  const j=job();j.logo={sourceType:'raster',originalFormat:'ai',name:'test.ai',vector:false,aspect:2,palette:[],data:'data:image/png;base64,AA',hasLightArtwork:true};
  assert.ok(preflight(j).some(i=>i.code==='ai-preview'&&i.level==='block'));
  assert.equal(canSeparateProduction(j),false);assert.ok(artworkNeedsContrast(j,'sky'));
});
// Minimal DOM fixture for parser logic in Node; DOMParser itself is supplied by browsers.
function element(localName,attrs={},children=[],textContent=''){
  return {localName,attributes:Object.entries(attrs).map(([name,value])=>({name,value})),children,textContent,
    getAttribute:k=>attrs[k]??null,hasAttribute:k=>Object.hasOwn(attrs,k),
    matches:sel=>sel.startsWith('.')?(attrs.class||'').split(/\s+/).includes(sel.slice(1)):sel===localName,
    querySelectorAll:()=>children.flatMap(c=>[c,...c.querySelectorAll('*')])};
}
test('Illustrator defs/styles resolved to explicit vector paint, local clip geometry excluded from palette',()=>{
  const root=element('svg',{viewBox:'0 0 30 10'},[
    element('defs',{},[element('style',{},[],'.cls-1{fill:#fff}.cls-2{fill:rgb(226,28,38)}'),element('clipPath',{id:'cp'},[element('rect',{width:'30',height:'10'})])]),
    element('g',{'clip-path':'url(#cp)'},[element('path',{id:'first',class:'cls-1',d:'M0 0H10V10Z'}),element('rect',{class:'cls-2',x:'10',width:'10',height:'10'}),element('rect',{fill:'#003399',x:'20',width:'10',height:'10'})])
  ]);
  globalThis.DOMParser=class{parseFromString(){return {documentElement:root,querySelector:()=>null};}};
  const logo=parseSafeSvg('<svg/>');
  assert.deepEqual(logo.palette,['#ffffff','#e21c26','#003399']);
  assert.match(logo.markup,/clip-path="url\(#sc-clip-0\)"/);
  assert.match(logo.markup,/fill="#ffffff"/);
  assert.doesNotMatch(logo.markup,/class=|<style/);
  root.children.push(element('script'));
  assert.throws(()=>parseSafeSvg('<svg/>'),/ไม่ปลอดภัย/);
  delete globalThis.DOMParser;
});
