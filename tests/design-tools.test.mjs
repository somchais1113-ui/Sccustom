import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {tools,filterTools,designToolsPage} from '../design-tools.js';
import {qrMatrix,qrSvg} from '../qr-studio.js';
import {removeConnected,sharpenPixels,outputDimensions} from '../image-studio.js';
test('nine built-in WebP cards and valid routes',async()=>{
 assert.equal(tools.length,9);
 for(const t of tools){const b=await readFile(new URL('../assets/design-tools/'+t.id+'.webp',import.meta.url));assert.equal(b.toString('ascii',8,12),'WEBP');}
 const html=designToolsPage('th',()=>'<i></i>');
 assert.equal((html.match(/class="dt-card"/g)||[]).length,9);
 assert.equal(filterTools('บาร์โค้ด','Barcode & Label').length,2);
 assert.equal(filterTools('','Favorites',['qr']).length,1);
 assert.equal(filterTools('','Packaging').length,3);
 assert.equal(filterTools('not-found').length,0);
 assert.equal(tools.find(t=>t.id==='mockup').target,'https://mockup-3d-box-studio.pages.dev/');
});
test('real QR encoder, correction levels, quiet zone and contrast',()=>{
 for(const level of ['L','M','Q','H']){
 const m=qrMatrix('https://example.com',level);assert.ok(m.length>=21);assert.equal(m[0][0],true);assert.equal(m[1][1],false);assert.match(qrSvg(m),new RegExp('viewBox="0 0 '+(m.length+8)+' '+(m.length+8)+'"'));
 }
 assert.ok(qrMatrix('ทดสอบ QR').length>=21);
 assert.throws(()=>qrMatrix(''));assert.throws(()=>qrSvg(qrMatrix('test'),'#ffffff','#000000'));
 assert.notDeepEqual(qrMatrix('one'),qrMatrix('two'));
});
test('connected background removal retains enclosed matching pixels and foreground',()=>{
 const white=[255,255,255,255],black=[0,0,0,255];
 const image=new Uint8ClampedArray(Array.from({length:25},(_,i)=>{let x=i%5,y=Math.floor(i/5);return x===0||x===4||y===0||y===4||i===12?white:black;}).flat());
 assert.equal(removeConnected(image,5,5,0,0,0),16);
 assert.equal(image[3],0);assert.equal(image[12*4+3],255);assert.equal(image[6*4+3],255);
 assert.deepEqual(outputDimensions(100,50,2),{width:200,height:100});
 assert.throws(()=>outputDimensions(4000,4000,2));
 const pixels=new Uint8ClampedArray(3*3*4).fill(100);pixels[16]=150;sharpenPixels(pixels,3,3,1);assert.equal(pixels[16],200);
});
