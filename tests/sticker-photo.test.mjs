import test from 'node:test';
import assert from 'node:assert/strict';
import {clonePatchPixels,stickerPatchProfile,stickerPhoto,stickerPhotoSummary,prepareStickerPhotos} from '../sticker-photo.js';
const product={id:'QTM-341224'};
const variants=['sky','pink','yellow','mint','purple','black'].map(id=>({id,photo:'assets/pen-'+id+'.webp'}));
test('patch profile is limited to all six original, inspected Quantum photos',()=>{
  for(const v of variants)assert.ok(stickerPatchProfile(product,v));
  assert.equal(stickerPatchProfile({id:'another'},variants[0]),null);
  assert.equal(stickerPatchProfile(product,{...variants[0],photo:'some-other-photo.webp'}),null);
});
test('clone copies original pixels from the same row, feathers seams and leaves outside untouched',()=>{
  const width=12,height=8,profile={width,height,source:[1,1,2,6],target:[5,1,6,6],feather:2};
  const data=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.set([x*20,y*20,100,255],(y*width+x)*4);
  const original=data.slice(),out=clonePatchPixels(data,width,height,profile);
  assert.deepEqual(data,original);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4;
    if(x<5||x>=11||y<1||y>=7)assert.deepEqual(out.slice(i,i+4),original.slice(i,i+4));
  }
  assert.deepEqual(out.slice((3*width+7)*4,(3*width+7)*4+4),original.slice((3*width+1)*4,(3*width+1)*4+4));
  const ix=(3*width+6)*4;
  assert.ok(out[ix]<original[ix]&&out[ix]>20);
  assert.throws(()=>clonePatchPixels(data,width+1,height,profile));
});
test('unknown products or changed assets never get silently retouched',async()=>{
  const job={stickerHandling:'remove'},other={id:'OTHER',variants};
  await prepareStickerPhotos(job,other);
  assert.equal(stickerPhotoSummary(job,other,variants),'unavailable');
  assert.equal(stickerPhoto(job,other,variants[0]),variants[0].photo);
  assert.equal(stickerPhotoSummary({stickerHandling:'keep'},product,variants),'original');
});

test('all six registered SMOOTH photos use their own matching clone profile; arbitrary photos do not',async()=>{
  const {productCatalog}=await import('../data.js');
  const smooth=productCatalog().find(p=>p.id==='QTM-314231');
  for(const v of smooth.variants){
    const profile=stickerPatchProfile(smooth,v);
    assert.ok(profile);
    assert.equal(profile.width,1300);
    assert.equal(profile.height,202);
    assert.equal(stickerPatchProfile(smooth,{...v,photo:'user-photo.png'}),null);
  }
});
