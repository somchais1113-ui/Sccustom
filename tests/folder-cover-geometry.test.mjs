import test from 'node:test';
import assert from 'node:assert/strict';
import {FOLDER_MASTERS,newFolder,folderGeometry,folderAssembly,cleanFolderDraft,setFolderDimension,setFolderCoverSync,selectFolderMaster,folderChecks} from '../folder-geometry.js';
import {folderSvg} from '../folder-export.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const endpoint=(p,s)=>[p.x+s*p.w/2*Math.cos(p.rotationY),p.z-s*p.w/2*Math.sin(p.rotationY)];
const samePoint=(a,b)=>a.forEach((v,i)=>near(v,b[i]));
const examples=[...FOLDER_MASTERS,{...FOLDER_MASTERS[2],front:300,back:253,hinge:7.3},{...FOLDER_MASTERS[0],front:20,back:1500,spine:1,hinge:50}];
for(const [i,m] of examples.entries()){
 test('flat 3D registers exactly against both 2D sides: '+i,()=>{
  const d={...newFolder(),...m,open:180},a=folderAssembly(d),o=folderGeometry(d),inside=folderGeometry(d,'inside'),offset=o.panels[1].x+o.spine/2;
  assert.equal(a.width,o.width);
  assert.equal(a.height,o.height);
  near(a.parts.reduce((sum,p)=>sum+p.w,0),o.width);
  for(const part of a.parts){
   const p=[...o.panels,...o.hinges].find(q=>q.id===part.id),q=[...inside.panels,...inside.hinges].find(q=>q.id===part.id);
   near(part.x-part.w/2+offset,p.x);near(part.x+part.w/2+offset,p.x+p.w);
   near(p.x+q.x+p.w,o.width);near(p.w,q.w);near(part.z,0);
  }
  assert.match(folderSvg(d,'outside',{},'cut'),new RegExp('width="'+o.artWidth+'mm"'));
 });
 test('fold joints stay connected through full opening range: '+i,()=>{
  for(const open of [0,1,30,60,90,120,179,180]){
   const a=folderAssembly({...m,open}),get=id=>a.parts.find(p=>p.id===id);
   const spine=get('spine');
   for(const [id,s] of [['back',-1],['front',1]]){
    const cover=get(id),hinge=get(id+'-hinge'),root=endpoint(spine,s);
    if(hinge){samePoint(endpoint(hinge,-s),root);samePoint(endpoint(hinge,s),endpoint(cover,-s));near(hinge.w,m.hinge);}
    else samePoint(endpoint(cover,-s),root);
    near(cover.w,m[id]);assert.ok(cover.thickness>0);
    if(open===0){near(Math.abs(cover.rotationY),Math.PI/2);near(endpoint(cover,s)[1]-endpoint(cover,-s)[1],-m[id]);}
   }
  }
 });
}
test('sync, asymmetric dimensions, preset switch, invalid edits and verification',()=>{
 const d=newFolder();d.verified=true;
 assert.equal(setFolderDimension(d,'front',240),true);assert.equal(d.back,240);assert.equal(d.name,'Custom size');assert.equal(d.verified,false);
 setFolderCoverSync(d,false);setFolderDimension(d,'back',250);assert.equal(d.front,240);assert.equal(d.back,250);
 const prior=structuredClone(d);
 for(const v of ['',null,undefined,NaN,19,1501])assert.equal(setFolderDimension(d,'front',v),false);
 assert.deepEqual(d,prior);setFolderCoverSync(d,true);assert.equal(d.back,240);
 selectFolderMaster(d,'binder-35');assert.equal(folderGeometry(d).width,540);assert.equal(d.name,FOLDER_MASTERS[1].name);
 d.verified=true;assert.equal(setFolderDimension(d,'front',246),false);assert.equal(d.verified,true);
 setFolderDimension(d,'bleed',4);assert.equal(d.id,'binder-35');assert.equal(d.verified,false);
});
test('draft normalization preserves asymmetric covers and clamps hinge consistently',()=>{
 const d=cleanFolderDraft({...newFolder(),front:300,back:230,coverSync:true,hinge:100,verified:true});
 assert.equal(d.coverSync,false);assert.equal(d.front,300);assert.equal(d.back,230);assert.equal(d.hinge,50);assert.equal(d.id,'custom');assert.equal(d.name,'Custom size');assert.equal(d.verified,false);
 assert.equal(cleanFolderDraft(JSON.parse(JSON.stringify(d))).hinge,50);
 assert.equal(folderGeometry(d).hinge,d.hinge);
 assert.equal(cleanFolderDraft({front:null,back:null}).front,231);
});
test('reference thickness collision warning never certifies manufacturing caliper',()=>{
 const d={...newFolder(),spine:1,hinge:0};
 assert.ok(folderAssembly(d).closedClearance<0);assert.ok(folderChecks(d).some(x=>x.text.includes('Caliper')));
 assert.ok(folderAssembly(newFolder()).closedClearance>0);
});

test('zero-hinge reference miter joins inner surfaces without overlapping boards',()=>{
 for(const open of [0,30,90,150,180]){
  const a=folderAssembly({...newFolder(),spine:96,hinge:0,open}),sp=a.parts[0],t=sp.thickness;
  for(const [id,s] of [['front',1],['back',-1]]){
   const p=a.parts.find(x=>x.id===id),local=-s*(p.w/2-a.miter);
   const x=p.x+local*Math.cos(p.rotationY)-t*Math.sin(p.rotationY);
   const z=p.z-local*Math.sin(p.rotationY)-t*Math.cos(p.rotationY);
   samePoint([x,z],[s*(sp.w/2-a.miter),-t]);
  }
 }
 assert.equal(folderAssembly(newFolder()).miter,0);
});

test('new folder defaults to outside 2D while saved draft preserves chosen view',()=>{const d=newFolder();assert.equal(d.face,'outside');assert.equal(cleanFolderDraft({...d,face:'3d'}).face,'3d');assert.equal(cleanFolderDraft({...d,face:'inside'}).face,'inside');});
