import {escapeHtml as e} from './data.js';
import {ARTWORK_FONTS,catalogTypeface,fileTypeface,outlineWithTypeface} from './text-outline.js?v=20261214-sleeve-font01';

const library=new Map();
let databasePromise;
function database(){
  if(!databasePromise)databasePromise=new Promise((resolve,reject)=>{
    const req=indexedDB.open('sccustom-artwork-fonts',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('fonts',{keyPath:'id'});
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  return databasePromise;
}
export function outlinedFontPreview(asset){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${e(asset.viewBox)}">${asset.markup}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}

export async function restoreArtworkFonts(){
  if(typeof indexedDB==='undefined')return;
  const db=await database();
  const records=await new Promise((resolve,reject)=>{
    const req=db.transaction('fonts').objectStore('fonts').getAll();
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  for(const record of records){if(/^SCFont[a-f0-9]{24}$/.test(record.id)&&record.file)library.set(record.id,record);}
}
export async function addArtworkFont(file){
  const typeface=await fileTypeface(file);
  const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
  const id='SCFont'+Array.from(new Uint8Array(digest).slice(0,12),v=>v.toString(16).padStart(2,'0')).join('');
  const sample=['Sample','ตัวอย่าง'].find(word=>[...word].every(char=>typeface.font.hasGlyphForCodePoint(char.codePointAt(0))));
  const preview=sample?outlinedFontPreview(outlineWithTypeface(typeface,sample)):null;
  const record={id,file,preview,label:typeface.family+(typeface.font.subfamilyName&&typeface.font.subfamilyName!=='Regular'?' '+typeface.font.subfamilyName:'')};
  if(!library.has(id)){
    const db=await database();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('fonts','readwrite');
      tx.objectStore('fonts').put(record);
      tx.oncomplete=()=>resolve();
      tx.onerror=()=>reject(tx.error);
      tx.onabort=()=>reject(tx.error);
    }).catch(()=>{throw Error('บันทึกไฟล์ฟอนต์ในเบราว์เซอร์ไม่ได้');});
    library.set(id,record);
  }
  return id;
}

export function localArtworkFont(id){return library.get(id);}
export function isArtworkFont(id){return ARTWORK_FONTS.includes(id)||library.has(id);}
export function artworkFontName(id){return library.get(id)?.label||(ARTWORK_FONTS.includes(id)?id:'Prompt');}
export function artworkFontCss(id){
  return `'${ARTWORK_FONTS.includes(id)?id:'Prompt'}',sans-serif`;
}
export async function artworkTypeface(id,weight){
  const local=library.get(id);
  return local?fileTypeface(local.file):catalogTypeface(id,weight);
}

export function artworkFontMenu(family,{weight=400,scope='text'}={}){
  const list=[...ARTWORK_FONTS.map(id=>({id,label:id,local:false})),...Array.from(library.values(),({id,label,preview})=>({id,label,preview,local:true}))];
  return `<div class="art-font-control"><span>ฟอนต์</span><details class="art-font-menu">
    <summary data-font-family aria-label="เลือกฟอนต์"><span>${e(artworkFontName(family))}</span><span aria-hidden="true">▾</span></summary>
    <div class="art-font-options" aria-label="รายการฟอนต์">
      ${list.map(({id,label,local,preview})=>`<button type="button" data-action="choose-artwork-font" data-scope="${scope}" data-family="${e(id)}" aria-pressed="${id===family}"><span>${e(label)}</span>${preview?`<img src="${e(preview)}" alt="ตัวอย่างฟอนต์">`:`<span style="font-family:${artworkFontCss(id)};font-weight:${+weight||400}">${local?'':'ตัวอย่าง Sample'}</span>`}</button>`).join('')}
    </div>
  </details></div>`;
}
