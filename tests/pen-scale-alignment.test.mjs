import test from 'node:test';
import assert from 'node:assert/strict';
import {photoCrop,photoStyle,containedPhoto,measurePhotoMask,dragPenPlacement} from '../pen-area.js';
import {PRODUCT,newJob,position,setJobProductLength,activateJobProduct,escapeHtml} from '../data.js';
import {penOverlayFrame} from '../print-layout.js';
import {artworkSheetPlan,customerProofMarkup} from '../artwork-sheet.js';
import {renderDraft} from '../draft-proof.js';

const clare={width:1300,height:202,left:95,right:1203};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
test('CLARE’s actual 1108px silhouette aligns exactly with 0 and 140 on a 1556px ruler, without distortion',()=>{
 const s=photoStyle(clare),w=1556,h=w/s.aspect,sourceX=w*s.leftPct/100,sourceW=w*s.widthPct/100;
 near(sourceX+clare.left/clare.width*sourceW,0);
 near(sourceX+clare.right/clare.width*sourceW,w);
 near(sourceW/h,clare.width/clare.height);
 const g=containedPhoto(w,h,clare.right-clare.left,clare.height);
 near(g.width,w);
 near(dragPenPlacement({x:0,y:0},w/2,0,g.width,g.height,140).x,70);
 near(dragPenPlacement({x:0,y:0},w/2,0,g.width,g.height,160).x,80);
});
test('photo mask uses actual visible length and recalculates with entered length, not transparent margins',()=>{
 const w=160,h=20,frame={width:w,height:h,left:10,right:150},mask=new Uint8Array(w*h);
 for(let y=4;y<16;y++)for(let x=10;x<150;x++)mask[y*w+x]=1;
 assert.deepEqual(photoCrop(frame,w,h),{x:10,y:0,width:140,height:20,aspect:7});
 const a=measurePhotoMask(mask,w,h,140,{x:0,y:0},false,frame);
 const b=measurePhotoMask(mask,w,h,160,{x:0,y:0},false,frame);
 assert.ok(Math.abs(b.width/a.width-160/140)<.001);
 assert.equal(a.height,8);
 assert.equal(measurePhotoMask(mask,w,h,140,{x:75,y:0},false,frame),null);
});
test('entered pen length changes ruler/overlay scale while artwork stays in mm, and exports use the same cropped frame',async()=>{
 const j=newJob(),old=structuredClone(j),v=j.productSpec.variants[0];
 v.photoFrame=clare;v.photo='custom-test.webp';activateJobProduct(j);
 try{
  const a=position(j),first=penOverlayFrame(a.safe,140,j);
  assert.equal(setJobProductLength(j,160),true);
  const plan=artworkSheetPlan(j),next=penOverlayFrame(position(j).safe,160,j);
  near(first.widthPct*140,next.widthPct*160);
  near(position(j).width,a.width);
  assert.equal(plan.penLength,160);
  assert.deepEqual(plan.rows[0].photoFrame,clare);
  const html=customerProofMarkup(plan,escapeHtml,x=>x);
  const s=photoStyle(clare);
  assert.ok(html.includes('width:'+s.widthPct+'%;left:'+s.leftPct+'%'));
  const oldImg=globalThis.Image,oldDoc=globalThis.document,draws=[];
  globalThis.Image=class{naturalWidth=1300;naturalHeight=202;set src(v){this.url=v;queueMicrotask(()=>this.onload());}};
  globalThis.document={baseURI:'https://example.test/',createElement:()=>({getContext:()=>({fillRect(){},fillText(){},drawImage(...args){draws.push(args);}})})};
  try{await renderDraft(plan,'png');const crop=draws.find(args=>args[0].url.includes('custom-test.webp'));assert.deepEqual(crop.slice(1,5),[95,0,1108,202]);near(crop[7]/crop[8],1108/202);}
  finally{globalThis.Image=oldImg;globalThis.document=oldDoc;}
 }finally{activateJobProduct(old);}
});
