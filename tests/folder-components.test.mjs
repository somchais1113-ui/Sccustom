import test from 'node:test';
import assert from 'node:assert/strict';
import {FOLDER_MASTERS,newFolder,cleanFolderDraft,folderGeometry,folderComponents,folderChecks,folderAssembly,newFolderHole,newFolderPocket,moveFolderComponentPanel,setFolderDimension,selectFolderMaster,pocketContour,pocketPath,pocketPoints,pocketWelds,holeOuterRadius,holePosition,componentFaceRect,spineLabelTextLayout} from '../folder-geometry.js';
import {folderSvg} from '../folder-export.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,`${a} != ${b}`);
test('all three reference masters get valid holes, pockets and dimension-driven hardware',()=>{
 for(const master of FOLDER_MASTERS){const d={...newFolder(),...master,mechanism:true,metalEdge:true};
  d.components.push(newFolderHole(d,'a'),newFolderPocket(d,'inside','b'));
  const c=folderComponents(d);assert.ok(c.holes[0].valid);assert.ok(c.pockets[0].valid);assert.equal(c.edges.length,8);
  assert.ok(c.mechanism);assert.ok(c.mechanism.radius*2+c.mechanism.tube+c.mechanism.plate<folderAssembly(d).closedClearance);
  assert.equal(c.mechanism.panel,master.id==='arch-96'?'back':'spine');assert.equal(c.mechanism.lever,master.id==='arch-96');
 }
});
test('narrow custom spines use a valid back hole instead of an impossible spine eyelet',()=>{
 for(const spine of [1,2,5,7,10]){const d={...newFolder(),front:20,back:20,height:20,hinge:0,spine};d.components.push(newFolderHole(d,'h'));assert.ok(folderComponents(d).holes[0].valid,JSON.stringify(d.components));}
});
test('new holes avoid default collision; plain hole ignores rim; overlapping rings block geometry',()=>{
 const d=newFolder();d.components.push(newFolderHole(d,'a'));d.components.push(newFolderHole(d,'b'));assert.ok(folderComponents(d).holes.every(h=>h.valid));const a=d.components[0];a.eyelet='plain';a.rim=30;assert.equal(holeOuterRadius(a),a.d/2);
 d.components[1].x=a.x;d.components[1].y=a.y;assert.ok(folderComponents(d).holes.every(h=>!h.valid));assert.ok(folderChecks(d).some(i=>i.text.includes('ซ้อนกัน')));
});
test('pocket maintains its own panel-relative x when adjacent board changes, without scaling',()=>{
 const d=newFolder();d.coverSync=false;const p=newFolderPocket(d,'outside','p');d.components.push(p);
 const local=p.x-folderGeometry(d).panels.find(q=>q.id===p.panel).x;
 setFolderDimension(d,'back',300);near(p.x-folderGeometry(d).panels.find(q=>q.id===p.panel).x,local);assert.equal(p.w,185);
 selectFolderMaster(d,'arch-96');near(p.x-folderGeometry(d).panels.find(q=>q.id===p.panel).x,local);assert.equal(p.notches[0].d,25);
 moveFolderComponentPanel(d,p,'back');assert.equal(p.panel,'back');assert.ok(p.x>=0&&p.x+p.w<=d.back);
});
test('pocket contour and sampled mesh share exact endpoints and notch radii on all sides',()=>{
 for(const side of ['top','right','bottom','left']){const p={x:0,y:0,w:100,h:80,notches:[{side,pos:.3,d:25}],weld:3,opening:side};
  const c=pocketContour(p);assert.equal(c.invalid.length,0);const n=c.notches[0];const pts=pocketPoints(p).filter(([x,y])=>Math.abs(Math.hypot(x-n.cx,y-n.cy)-12.5)<.00001);assert.ok(pts.length>=32);
  assert.match(pocketPath(p),/A12.5 12.5 0 0 0/);assert.equal(pocketWelds(p).length,3);assert.ok(pocketWelds(p).every(w=>w.side!==side));
 }
});
test('invalid notch and oversized pocket remain reviewable but invalid physical geometry',()=>{
 const d=newFolder(),p=newFolderPocket(d,'inside','p');p.w=20;p.notches.push({...p.notches[0]});d.components.push(p);assert.equal(folderComponents(d).pockets[0].valid,false);
 assert.match(folderSvg(d,'inside',{},'cut'),/INVALID COMPONENT GEOMETRY/);d.innerPocketEnabled=false;assert.equal(folderComponents(d).pockets.length,0);
});
test('2D hardware is correctly mirrored, not baked into print or dieline',()=>{
 const d={...newFolder(),mechanism:true,metalEdge:true};const g=folderGeometry(d),i=folderGeometry(d,'inside');
 for(const part of folderComponents(d).edges){const a=componentFaceRect(g,part,'outside'),b=componentFaceRect(i,part,'inside');near(a.x+b.x+part.w,g.width);}
 d.components.push(newFolderHole(d,'h'));for(const face of ['outside','inside']){const svg=folderSvg(d,face);assert.match(svg,/data-folder-component="metal-edge"/);assert.match(svg,/data-folder-component="eyelet"/);assert.doesNotMatch(folderSvg(d,face,{},'cut'),/data-folder-component="metal-edge"|data-folder-component="eyelet"/);}
 assert.match(folderSvg(d,'inside'),/data-folder-component="mechanism"/);
 assert.doesNotMatch(folderSvg(d,'inside',{},'surface'),/data-folder-component="mechanism"/);
});
test('spine label text, artwork rotation, opacity and clipping appear identically in outside surface',()=>{
 const d=newFolder();d.label.enabled=true;d.text.label='LABEL TEST';const aid='a'.repeat(64);d.art.label=[{id:'l',assetId:aid,x:1,y:2,w:8,h:20,rotation:15,opacity:50}];const assets={[aid]:'data:image/svg+xml;base64,PHN2Zy8+'};
 const outside=folderSvg(d,'outside',assets,'surface'),label=folderSvg(d,'label',assets,'proof');
 for(const svg of [outside,label]){assert.match(svg,/LABEL TEST/);assert.match(svg,/rotate\(15 5 12\)/);assert.match(svg,/opacity="0.5"/);}
 assert.match(outside,/clip-path="url\(#folder-label-clip\)"/);assert.doesNotMatch(folderSvg(d,'outside',assets,'cut'),/LABEL TEST/);
 d.label.w=99;assert.equal(folderComponents(d).label.valid,false);assert.doesNotMatch(folderSvg(d,'outside',assets,'surface'),/LABEL TEST/);
});
test('legacy draft components survive sanitization and hardware switches',()=>{
 const d=newFolder();d.components.push(newFolderHole(d,'h'),newFolderPocket(d,'inside','p'));d.mechanism=true;d.metalEdge=true;d.innerPocketEnabled=false;d.label.enabled=true;
 const clean=cleanFolderDraft(JSON.parse(JSON.stringify(d)));assert.equal(clean.components.length,2);assert.equal(clean.innerPocketEnabled,false);assert.equal(folderComponents(clean).pockets.length,0);assert.ok(clean.mechanism&&clean.metalEdge&&clean.label.enabled);
});

test('portrait spine text runs along long axis and wide label text fits horizontally',()=>{
 const long='REFERENCE 2026',portrait=spineLabelTextLayout({w:15,h:150},long),wide=spineLabelTextLayout({w:100,h:20},long);
 assert.equal(portrait.rotation,-90);assert.equal(wide.rotation,0);assert.ok(portrait.fontSize*long.length<=150);assert.ok(wide.fontSize*long.length<=100);
});
