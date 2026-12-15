import test from 'node:test';
import assert from 'node:assert/strict';
import {containedPhoto,dragPenPlacement,measurePhotoMask,artworkCentre} from '../pen-area.js';
import {PRODUCT,newJob,position,variantDisplayName,escapeHtml} from '../data.js';
import {penOverlayFrame,layoutFingerprint,layoutFor} from '../print-layout.js';
import {preflight} from '../exporter.js';
import {artworkSheetPlan,customerProofMarkup,sheetLayout,penRows} from '../artwork-sheet.js';
import {renderDraft} from '../draft-proof.js';

test('free placement uses uniform photo scale and remains independent of artwork safe frame',()=>{
 const j=newJob(),old=position(j),fingerprint=layoutFingerprint(j,PRODUCT);
 assert.deepEqual(containedPhoto(1000,200,1400,140),{x:0,y:50,width:1000,height:100});
 j.penPlacement=dragPenPlacement({x:0,y:0},320,45,1400,180,140);
 assert.deepEqual(j.penPlacement,{x:32,y:4.5});
 const p=position(j),o=penOverlayFrame(p.safe,140,j);
 assert.equal(p.width,old.width);assert.equal(p.height,old.height);
 assert.equal(o.shiftYPct,100);assert.equal(o.shiftXPct,100*32/28.3);
 assert.notEqual(layoutFingerprint(j,PRODUCT),fingerprint);
 assert.equal(p.safe.verified,false);assert.ok(preflight(j).some(i=>i.code==='profile'));
 assert.equal(artworkCentre(p,j).y,4.5);
 const verified={productId:PRODUCT.id,method:PRODUCT.printProcess,locationId:'barrel',revision:'TEST',verified:true,areaMm:{width:28.3,height:4.5},marginsMm:{left:.5,right:.5,top:.25,bottom:.25},minGapMm:.3};
 assert.equal(layoutFor(newJob(),PRODUCT,[verified]).safe.verified,true);
 assert.equal(layoutFor(j,PRODUCT,[verified]).safe.verified,false);
});
test('visual estimation uses the location, not the old fixed centre; out-of-image cannot certify area',()=>{
 const w=140,h=20,mask=new Uint8Array(w*h);
 for(let y=4;y<16;y++)for(let x=10;x<125;x++)mask[y*w+x]=1;
 for(let y=1;y<18;y++)for(let x=65;x<85;x++)mask[y*w+x]=1;
 const center=measurePhotoMask(mask,w,h,140,{x:0,y:0});
 const left=measurePhotoMask(mask,w,h,140,{x:-45,y:0});
 assert.ok(center.height>left.height);
 assert.equal(measurePhotoMask(mask,w,h,140,{x:-69,y:0}),null);
 assert.equal(measurePhotoMask(mask,w,h,140,{x:0,y:10}),null);
});
test('Product field contains every selected colour code, no unselected codes, on HTML and raster plan',async()=>{
 const j=newJob(),variants=PRODUCT.variants,selected=variants.filter((_,i)=>i%2===0);
 variants.forEach((v,i)=>{j.variants[v.id].enabled=i%2===0;v.sku='TEST'+String(i+1).padStart(3,'0');});
 try{
  j.penPlacement={x:32,y:4.5};
  const plan=artworkSheetPlan(j),codes=plan.productLines.join(' ');
  for(const v of selected)assert.ok(codes.includes(variantDisplayName(v)));
  for(const v of variants.filter(v=>!selected.includes(v)))assert.ok(!codes.includes(variantDisplayName(v)));
  const html=customerProofMarkup({...plan,brand:{url:'test.svg',name:'Test'}},escapeHtml,x=>x);
  const field=html.split('class="art-product-codes"')[1].split('</section>')[0];
  for(const v of selected)assert.ok(field.includes(variantDisplayName(v)));
  assert.match(html,/transform:translate\([^;]+,50%\)/);
  const sheet=sheetLayout(plan);assert.ok(sheet.actual.y>101);assert.ok(penRows(plan).at(-1).y+penRows(plan).at(-1).h<=284.000001);
  const oldImg=globalThis.Image,oldDoc=globalThis.document,labels=[],draws=[];
  globalThis.Image=class{naturalWidth=1400;naturalHeight=180;set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
  globalThis.document={baseURI:'https://example.test/',createElement:()=>({getContext:()=>({fillRect(){},fillText(v){labels.push(v);},drawImage(...args){draws.push(args);}})})};
  try{await renderDraft(plan,'png');for(const line of plan.productLines)assert.ok(labels.includes(line));}
  finally{globalThis.Image=oldImg;globalThis.document=oldDoc;}
 }finally{variants.forEach(v=>delete v.sku);}
});
