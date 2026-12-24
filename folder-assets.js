const DB='sccustom-folder-assets-v1';
function openDb(){return new Promise((res,rej)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore('assets');req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error);});}
async function request(mode,fn){const db=await openDb();try{return await new Promise((res,rej)=>{const tx=db.transaction('assets',mode),req=fn(tx.objectStore('assets'));tx.oncomplete=()=>res(req.result);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);});}finally{db.close();}}
export const getFolderAsset=id=>request('readonly',s=>s.get(id));
export const saveFolderAsset=(id,value)=>request('readwrite',s=>s.put(value,id));
export function dataURL(blob){if(typeof FileReader==='undefined')return blob.arrayBuffer().then(b=>'data:'+blob.type+';base64,'+btoa(Array.from(new Uint8Array(b),x=>String.fromCharCode(x)).join('')));return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(blob);});}
const image=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error('เปิดภาพไม่ได้'));i.src=src;});
const PDF='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
export async function importFolderAsset(file){
 if(file.size>50*1024*1024||!file.size)throw Error('ไฟล์ต้องมีขนาด 1 byte – 50 MB');
 const format=file.name.split('.').pop().toLowerCase();
 if(!['png','jpg','jpeg','webp','svg','pdf','ai','tif','tiff'].includes(format))throw Error('ชนิดไฟล์ไม่รองรับ');
 let width,height,pixels=null,preview=null,sourceNote='';
 const original=new Blob([file],{type:file.type||'application/octet-stream'});
 if(format==='pdf'||format==='ai'){
  const lib=await import(PDF+'pdf.mjs');lib.GlobalWorkerOptions.workerSrc=PDF+'pdf.worker.mjs';
  const task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,enableXfa:false});
  try{const doc=await task.promise;if(doc.numPages!==1)throw Error('กรุณาแยก PDF/AI เป็นหนึ่งหน้าต่อไฟล์');
   const page=await doc.getPage(1),base=page.getViewport({scale:1}),vp=page.getViewport({scale:Math.min(4,1800/Math.max(base.width,base.height))});width=base.width*25.4/72;height=base.height*25.4/72;
   const c=document.createElement('canvas');c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);await page.render({canvasContext:c.getContext('2d'),viewport:vp,background:'rgba(0,0,0,0)'}).promise;preview=await new Promise(r=>c.toBlob(r,'image/png'));sourceNote='PDF/AI preview only; source retained';
  }finally{await task.destroy();}
 }else if(format==='svg'){
  const raw=await file.text(),doc=new DOMParser().parseFromString(raw,'image/svg+xml'),svg=doc.documentElement;
  if(svg.localName!=='svg'||doc.querySelector('parsererror'))throw Error('SVG ไม่ถูกต้อง');
  // Image context never executes script; reject external dependencies and active elements for predictable proof.
  if(doc.querySelector('script,foreignObject,iframe,object,embed')||Array.from(doc.querySelectorAll('*')).some(el=>Array.from(el.attributes).some(a=>/^on/i.test(a.name)||(/(?:^|:)href$/i.test(a.name)&&!a.value.startsWith('#')&&!/^data:image\/(png|jpeg|webp);base64,/i.test(a.value))||/url\(\s*['"]?(?:https?:|\/\/)/i.test(a.value)))||/@import|url\(\s*['"]?(?:https?:|\/\/)/i.test(raw))throw Error('SVG มีเนื้อหา active หรือ external dependency กรุณาแปลงเป็น self-contained SVG');
  const vb=(svg.getAttribute('viewBox')||'').trim().split(/[ ,]+/).map(Number);
  const mm=v=>{const m=String(v||'').match(/^([\d.]+)(mm|cm|in|pt|px)?$/);return m?+m[1]*({mm:1,cm:10,in:25.4,pt:25.4/72,px:25.4/96}[m[2]||'px']):0;};
  width=mm(svg.getAttribute('width'))||(vb[2]||100)*25.4/96;height=mm(svg.getAttribute('height'))||(vb[3]||100)*25.4/96;preview=new Blob([raw],{type:'image/svg+xml'});sourceNote='SVG original bytes retained';
 }else{
  const object=URL.createObjectURL(original);try{const i=await image(object);pixels=[i.naturalWidth,i.naturalHeight];width=pixels[0]*25.4/300;height=pixels[1]*25.4/300;
   const scale=Math.min(1,1800/Math.max(...pixels)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(pixels[0]*scale));c.height=Math.max(1,Math.round(pixels[1]*scale));c.getContext('2d').drawImage(i,0,0,c.width,c.height);preview=await new Promise(r=>c.toBlob(r,'image/png'));sourceNote='Raster size initially estimated at 300 DPI; verify physical size';
  }finally{URL.revokeObjectURL(object);}
 }
 if(!preview||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error('ไม่สามารถอ่านขนาดต้นฉบับ');
 const digest=await crypto.subtle.digest('SHA-256',await original.arrayBuffer()),assetId=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
 await saveFolderAsset(assetId,{original,preview,name:file.name,format,width,height,pixels,sourceNote});
 return {assetId,id:crypto.randomUUID(),name:file.name,format,width,height,pixels,sourceNote,locked:true,rotation:0,full:true,hidden:false};
}
