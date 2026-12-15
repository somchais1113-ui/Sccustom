import test from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {productCatalog,savedProductMasters,saveProductMaster} from '../data.js';

test('the built-in SMOOTH 05 catalog exposes six distinct previews alongside the existing Quantum model',async()=>{
  const catalog=productCatalog();
  assert.equal(catalog[0].id,'QTM-341224');
  const smooth=catalog.find(product=>product.id==='QTM-314231');
  assert.equal(smooth.series,'SMOOTH 05');
  assert.equal(smooth.previewOnly,true);
  assert.deepEqual(smooth.variants.map(variant=>variant.name),['ฟ้า','ชมพู','เขียว','แดง','พีช','ม่วง']);
  assert(smooth.variants.filter(variant=>['green','red'].includes(variant.id)).every(variant=>!variant.sku));
  await Promise.all(smooth.variants.map(variant=>access(new URL('../'+variant.photo,import.meta.url))));
});

test('saving or reimporting a user catalog preserves the built-in products without duplicating them',t=>{
  let stored;
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>stored,setItem:(_,value)=>{stored=value;}}});
  t.after(()=>original?Object.defineProperty(globalThis,'localStorage',original):delete globalThis.localStorage);
  const smooth=productCatalog().find(product=>product.id==='QTM-314231');
  saveProductMaster({...smooth,name:'Local SMOOTH 05'});
  saveProductMaster({...smooth,name:'Local SMOOTH 05 revised'});
  assert.equal(savedProductMasters().length,1);
  assert.equal(productCatalog().filter(product=>product.id==='QTM-314231').length,1);
  assert.equal(productCatalog().find(product=>product.id==='QTM-314231').name,'Local SMOOTH 05 revised');
  assert.equal(productCatalog()[0].id,'QTM-341224');
});

test('public model names follow the brand-code and series pattern without changing IDs',async()=>{
  const {productDisplayName,refreshProductPhotos,activateJobProduct,PRODUCT}=await import('../data.js');
  const smooth=productCatalog().find(p=>p.id==='QTM-314231');
  assert.equal(productDisplayName(smooth),'QTM-SMOOTH 05');
  assert.equal(productDisplayName(productCatalog()[0]),'QTM-341224');
  assert.equal(productDisplayName({brand:'Elfen',model:'EFN-Super 07'}),'EFN-SUPER 07');
  const old={...smooth,variants:smooth.variants.map(v=>({...v,photo:v.photo.replace('v002','v001')}))};
  old.variants[1].photo='custom-pink.webp';
  const refreshed=refreshProductPhotos(old);
  assert.equal(refreshed.variants[0].photo,smooth.variants[0].photo);
  assert.equal(refreshed.variants[1].photo,'custom-pink.webp');
  assert.equal(old.variants[0].photo,smooth.variants[0].photo.replace('v002','v001'));
  const job={productSpec:old,productId:old.id,variants:{sky:{enabled:false}},selectedVariant:'pink',fit:77};
  try{
    activateJobProduct(job);
    assert.equal(PRODUCT.variants[0].photo,smooth.variants[0].photo);
    assert.equal(job.productId,old.id);
    assert.equal(job.variants.sky.enabled,false);
    assert.equal(job.fit,77);
    assert.equal(job.selectedVariant,'pink');
    assert.equal(PRODUCT.previewOnly,true);
  }finally{activateJobProduct({productSpec:productCatalog()[0]});}
});
