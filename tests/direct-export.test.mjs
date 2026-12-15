import test from 'node:test';
import assert from 'node:assert/strict';
import {newJob,PRODUCT,position,setProductionMethod} from '../data.js';
import {canExportProduction,canSeparateProduction,createProductionSvgFile,createProductionZipFile,openPdfPrint} from '../exporter.js';

const vector=()=>{const j=newJob();j.logo={sourceType:'svg',name:'customer.svg',vector:true,viewBox:'0 0 20 5',aspect:4,palette:['#000000'],markup:'<rect x="0" y="0" width="20" height="5" fill="#000000"/>'};j.penPlacement={x:15,y:2};j.printAreaOverride={width:22,height:5};j.designReview={status:'pending'};return j;};
test('direct SVG and ZIP work from moved artwork, manual dimensions and no approval; no state mutation',async()=>{
  const j=vector(),original=structuredClone(j);
  assert.equal(position(j).safe.verified,false);
  assert.equal(canExportProduction(j),true);
  assert.equal(canSeparateProduction(j),true);
  const svg=await createProductionSvgFile(j).blob.text();
  assert.match(svg,/width="22mm" height="5mm"/);
  assert.match(svg,/<rect /);
  const zip=createProductionZipFile(j),files=new Map(zip.entries);
  assert.equal(zip.blob.type,'application/zip');
  assert.ok([...files.keys()].some(k=>k.includes('SEPARATION-1')));
  const manifest=JSON.parse(files.get('JOB-MANIFEST.json'));
  assert.equal(manifest.customerApproved,false);
  assert.equal(manifest.profileVerified,false);
  assert.deepEqual(j,original);
});
test('raster artwork and ink mismatch export honest composite files, not empty separation files',async()=>{
  const j=vector();j.logo={sourceType:'raster',data:'data:image/png;base64,TEST',aspect:4,vector:false};
  assert.equal(canExportProduction(j),true);
  assert.equal(canSeparateProduction(j),false);
  assert.match(await createProductionSvgFile(j).blob.text(),/<image /);
  let zip=createProductionZipFile(j);
  assert.ok(zip.entries.some(([name])=>name.includes('COMPOSITE')));
  assert.ok(zip.entries.every(([name])=>!name.includes('SEPARATION-')));
  assert.equal(JSON.parse(new Map(zip.entries).get('JOB-MANIFEST.json')).separationsIncluded,false);
  j.logo=vector().logo;j.inkCount=2;
  assert.equal(canSeparateProduction(j),false);
  assert.ok(createProductionZipFile(j).entries.every(([name])=>!name.includes('SEPARATION-')));
});
test('PDF actions open documents without profile, approval, brand logo or factory validation',()=>{
  const j=vector(),prevDoc=globalThis.document,prevWin=globalThis.window;
  const button={disabled:true,addEventListener(){}},status={hidden:true};let html='';
  globalThis.document={baseURI:'https://example.test/'};
  globalThis.window={open:()=>({document:{open(){},close(){},write(s){html=s;},querySelector(){return null;},getElementById:id=>id==='proof-print'?button:status},focus(){}})};
  try{
    openPdfPrint(j,'proof');assert.match(html,/ARTWORK FOR SILKSCREEN/);assert.equal(button.disabled,false);
    openPdfPrint(j,'production');assert.match(html,/PRODUCTION SPECIFICATION/);assert.equal(button.disabled,false);
    setProductionMethod(j,'Engraving');openPdfPrint(j,'production');assert.match(html,/Engraving/);
    assert.equal(canExportProduction(j),true);assert.ok(createProductionZipFile(j).entries.every(([name])=>!name.includes('SEPARATION-')));
  }finally{setProductionMethod(j,'Silkscreen');globalThis.document=prevDoc;globalThis.window=prevWin;}
});
test('only missing actual artwork or selected variants prevent actual export',()=>{
  assert.equal(canExportProduction(newJob()),false);
  const j=vector();Object.values(j.variants).forEach(v=>v.enabled=false);
  assert.equal(canExportProduction(j),false);
  assert.throws(()=>createProductionSvgFile(j),/เลือกสีด้าม/);
});
