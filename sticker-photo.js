// SCCUSTOM: reversible, local Clone Stamp preview. Never modifies the source image,
// artwork geometry, product colour, or production assets. Profile coordinates are
// in the exact bundled product photos, not scaled UI pixels.
const QUANTUM_PATCH=Object.freeze({
  width:970,height:151,
  source:Object.freeze([630,26,18,42]),
  target:Object.freeze([649,26,202,42]),
  feather:7
});
// Inspected the shared SMOOTH 05 layer registration for all six PSD colours.
const SMOOTH_PATCH=Object.freeze({
  width:1300,height:202,
  source:Object.freeze([810,48,36,60]),
  target:Object.freeze([878,48,280,60]),
  feather:7
});
const smoothColours=new Set(['sky','pink','green','red','peach','purple']);
const colours=new Set(['sky','pink','yellow','mint','purple','black']);
export function stickerPatchProfile(product,variant){
  if(product?.id==='QTM-314231'&&smoothColours.has(variant?.id)&&
    variant.photo==='assets/products/quantum/QTM-314231/qtm_314231_'+variant.id+'_side_web_v002.webp')return SMOOTH_PATCH;
  return product?.id==='QTM-341224'&&colours.has(variant?.id)&&
    variant.photo==='assets/pen-'+variant.id+'.webp'?QUANTUM_PATCH:null;
}
export function clonePatchPixels(pixels,width,height,profile){
  if(!profile||width!==profile.width||height!==profile.height||
    pixels.length!==width*height*4)throw Error('ขนาดภาพไม่ตรงกับโปรไฟล์ลอกสติ๊กเกอร์');
  const [sx,sy,sw,sh]=profile.source,[tx,ty,tw,th]=profile.target;
  if(sh!==th||![sx,sy,sw,sh,tx,ty,tw,th].every(Number.isInteger)||
    sx<0||sy<0||tx<0||ty<0||sw<=0||sh<=0||tw<=0||th<=0||sx+sw>width||tx+tw>width||sy+sh>height||ty+th>height)
    throw Error('พื้นที่คัดลอกผิวไม่ถูกต้อง');
  const original=new Uint8ClampedArray(pixels),out=new Uint8ClampedArray(pixels);
  const f=Math.max(1,profile.feather||1);
  for(let y=0;y<th;y++)for(let x=0;x<tw;x++){
    const t=Math.min(1,Math.min(x,y,tw-1-x,th-1-y)/f);
    const mix=t*t*(3-2*t);
    const sampleX=sx+Math.round(x*(sw-1)/Math.max(1,tw-1));
    const src=((sy+y)*width+sampleX)*4,dst=((ty+y)*width+tx+x)*4;
    for(let c=0;c<4;c++)out[dst+c]=Math.round(original[dst+c]*(1-mix)+original[src+c]*mix);
  }
  return out;
}
export const PRINT_SIDE_OPTIONS=Object.freeze([
  {value:'opposite', label:'ด้านข้างฝั่งตรงข้ามโลโก้เดิม'},
  {value:'standard', label:'ด้านข้างฝั่งโลโก้เดิม'}
]);
export const printSide=job=>job?.printSide==='standard'?'standard':'opposite';
export const printSideLabel=job=>PRINT_SIDE_OPTIONS.find(x=>x.value===printSide(job)).label;
const cache=new Map();
const key=(product,v)=>product.id+'|'+v.id+'|'+v.photo;
export function stickerPhotoState(job,product,v){
  if(job?.stickerHandling!=='remove')return 'original';
  if(!stickerPatchProfile(product,v))return 'unsupported';
  return cache.get(key(product,v))?.state||'pending';
}
export function stickerPhoto(job,product,v){
  if(stickerPhotoState(job,product,v)==='ready')return cache.get(key(product,v)).url;
  return v.photo;
}
export function stickerPhotoSummary(job,product,variants){
  if(job?.stickerHandling!=='remove')return 'original';
  const states=variants.map(v=>stickerPhotoState(job,product,v));
  if(states.includes('pending'))return 'pending';
  if(states.includes('error')||states.includes('unsupported'))return 'unavailable';
  return states.length?'ready':'original';
}
export function stickerPhotoMessage(state){
  return ({pending:'กำลังคัดลอกผิวเพื่อลอกสติ๊กเกอร์…',
    unavailable:'บางสี/รุ่นยังไม่มีภาพลอกสติ๊กเกอร์ · แสดงภาพต้นฉบับ โปรดตรวจสินค้าจริง',
    ready:'ภาพจำลองลอกสติ๊กเกอร์ · คัดลอกผิวจากด้ามเดิม'})[state]||'';
}
function loadPhoto(url){
  return new Promise((resolve,reject)=>{
    const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('โหลดภาพต้นฉบับไม่ได้'));img.src=url;
  });
}
export async function prepareStickerPhotos(job,product,variants=product.variants){
  if(job?.stickerHandling!=='remove')return;
  await Promise.all(variants.map(v=>{
    const profile=stickerPatchProfile(product,v);
    if(!profile)return;
    const k=key(product,v),existing=cache.get(k);
    if(existing)return existing.promise;
    const entry={state:'pending',url:null,promise:null};
    cache.set(k,entry);
    entry.promise=(async()=>{
      try{
        const image=await loadPhoto(new URL(v.photo,document.baseURI).href);
        const canvas=document.createElement('canvas');
        canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        if(!ctx)throw Error('ไม่สามารถประมวลผลภาพได้');
        ctx.drawImage(image,0,0);
        const frame=ctx.getImageData(0,0,canvas.width,canvas.height);
        frame.data.set(clonePatchPixels(frame.data,canvas.width,canvas.height,profile));
        ctx.putImageData(frame,0,0);
        entry.url=canvas.toDataURL('image/png');
        if(!entry.url.startsWith('data:image/png;base64,'))throw Error('สร้างภาพไม่สำเร็จ');
        entry.state='ready';
      }catch(_){entry.state='error';}
    })();
    return entry.promise;
  }));
}
