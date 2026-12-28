import test from 'node:test';
import assert from 'node:assert/strict';
import {newFolder,cleanFolderDraft,folderGeometry,pocketPath,holePosition,artworkBox,folderChecks} from '../folder-geometry.js';
import {folderSvg,folderPackage} from '../folder-export.js';
import {folderWorkspace} from '../folder-studio.js';
import {readFile} from 'node:fs/promises';
test('reference board, independent bleed and mirror orientation use real mm',()=>{
 const d=newFolder();assert.equal(folderGeometry(d).width,485);d.front=240;d.back=230;d.wrap=15;d.innerWrap=0;
 const o=folderGeometry(d),i=folderGeometry(d,'inside');assert.equal(o.panels[0].id,'back');assert.equal(i.panels[0].id,'front');assert.equal(o.artWidth,o.width+36);assert.equal(i.artWidth,i.width+6);
 const h={panel:'spine',x:7,y:100};assert.equal(holePosition(o,h,'outside').x+holePosition(i,h,'inside').x,o.width);
});
test('pocket resize preserves diameter, semicircular arc; overlapping notch rejected',()=>{
 const p={type:'pocket',face:'outside',panel:'front',x:260,y:20,w:185,h:170,weld:3,notches:[{side:'top',pos:.5,d:25}]};
 assert.match(pocketPath(p),/A12.5 12.5 0 0 0/);p.w=70;assert.match(pocketPath(p),/A12.5 12.5 0 0 0/);
 const d=newFolder();d.components=[p];p.notches.push({...p.notches[0]});assert.ok(folderChecks(d).some(i=>/รอยเว้า/.test(i.text)));
});
test('original size, fit and fill keep aspect ratio; full coverage checks bleed',()=>{
 const a={width:200,height:100};const b={x:-3,y:-3,w:100,h:100};assert.equal(artworkBox(a,b,'original').w,200);assert.equal(artworkBox(a,b,'fit').h,50);assert.equal(artworkBox(a,b,'fill').w,200);
 const d=newFolder();d.art.outside=[{...a,...artworkBox(a,b,'fit'),assetId:'x',name:'art',full:true,rotation:0}];assert.ok(folderChecks(d).some(i=>i.text.includes('Bleed')));
});
test('technical cut excludes artwork and material, proof masks physical holes',()=>{
 const d=newFolder();d.components=[{type:'hole',panel:'spine',x:9.5,y:200,d:9,rim:2,eyelet:'silver'}];d.text.outside='<script>bad</script>';
 const cut=folderSvg(d,'outside',{},'cut'),proof=folderSvg(d,'outside',{},'proof');
 assert.match(cut,/width="491mm" height="316mm"/);assert.doesNotMatch(cut,/bad|#26345f/);assert.match(proof,/mask="url\(#folder-holes\)"/);assert.doesNotMatch(proof,/<script>/);assert.match(proof,/&lt;script&gt;/);
});
test('ZIP contains exact original bytes and rejects missing or modified source',async()=>{
 const d=newFolder(),original=new Blob(['<svg xmlns="http://www.w3.org/2000/svg"/>'],{type:'image/svg+xml'}),bytes=new Uint8Array(await original.arrayBuffer()),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 d.art.outside=[{assetId:hash,id:'1',name:'customer.svg',format:'svg',x:0,y:0,w:100,h:100,rotation:0,full:false}];
 const p=await folderPackage(d,{},async()=>({original,preview:original}));
 assert.equal(p.blob.type,'application/zip');const source=p.files.find(f=>f[0].startsWith('originals/'));assert.deepEqual(source[1],bytes);assert.ok(p.files.some(f=>f[0]==='inside-technical-dieline.svg'));const layout=p.files.find(f=>f[0]==='outside-source-layout-REVIEW.svg');assert.ok(layout);assert.match(layout[1],/width="491mm"/);assert.ok(layout[1].includes(btoa(String.fromCharCode(...bytes))));assert.doesNotMatch(layout[1],/#26345f/);assert.ok(p.files.some(f=>f[0]==='README.txt'&&f[1].includes('NOT PRESS READY')));
 await assert.rejects(folderPackage(d,{},async()=>null),/ต้นฉบับ/);await assert.rejects(folderPackage(d,{},async()=>({original:new Blob(['x']),preview:original})),/SHA-256/);
});
test('import sanitizes malicious and invalid state; app uses isolated folder module',async()=>{
 const d=cleanFolderDraft({front:-10,spine:0,surfaces:{outside:{color:'" onclick="x'}},art:{outside:[{assetId:'javascript:foo'}]}});
 assert.equal(d.front,20);assert.equal(d.spine,1);assert.equal(d.surfaces.outside.color,'#26345f');assert.deepEqual(d.art.outside,[]);
 const app=await readFile(new URL('../app.js',import.meta.url),'utf8');assert.match(app,/value:'Folder'/);assert.match(app,/if\(folderEditorActive\(\)\)return folderWorkspace/);
 assert.match(folderWorkspace({},()=>'', '<select></select>'),/data-folder-workspace/);
});

test('V09 production presets and recovered fields survive cleaning and export',()=>{
 const d=cleanFolderDraft({...newFolder(),innerPocketEnabled:false,metalEdge:true,art:{outside:[{id:'a',assetId:'a'.repeat(64),name:'art.svg',format:'svg',width:10,height:10,w:10,h:10,opacity:75}]}});
 assert.equal(d.innerPocketEnabled,false);assert.equal(d.metalEdge,true);assert.equal(d.art.outside[0].opacity,75);
 assert.match(folderSvg(d,'outside',{['a'.repeat(64)]:'data:image/svg+xml;base64,PHN2Zy8+'},'proof'),/opacity="0.75"/);
 assert.equal(folderGeometry({...d,front:277,back:277,spine:96,hinge:0}).width,650);
});
