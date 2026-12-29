const ROOT='https://barcodezyofficial.vercel.app/';
export const tools=[
 ['customize','Customize Studio','Customize','pen','editor','ออกแบบสินค้าสั่งทำ วางโลโก้และข้อความบนด้ามปากกา','Customize products, logos and text on pen barrels.','#f9d7e0','#b63057'],
 ['carton','Carton Studio','Packaging','bag','https://carton-studio.pages.dev/','สร้างแบบคลี่กล่องและออกแบบบรรจุภัณฑ์','Create carton dielines and packaging artwork.','#e6daf9','#7746b5'],
 ['barcode','Barcode Generator','Barcode & Label','barcode',ROOT+'barcode.html?workspace=guest','สร้างบาร์โค้ดเดี่ยวหรือหลายรายการจากข้อมูล Excel','Generate single or batch barcodes from Excel.','#d8eafb','#235f9d'],
 ['template','Template Studio','Barcode & Label','layers',ROOT+'studio.html','แก้ไขข้อความ ราคา และบาร์โค้ดบนฉลาก จัดวาง A4 ขนาดจริง','Update label text, prices and barcodes; lay out at actual A4 size.','#fce3cf','#a45130'],
 ['sticker','Sticker Studio','Packaging','sticker',ROOT+'sticker.html','จัดแผ่นสติกเกอร์ แยก Artwork และ Die-cut สำหรับงานผลิต','Arrange sticker sheets, artwork and die-cut.','#d2f2e8','#197561'],
 ['converter','File Converter','Utilities','convert','https://pornra.github.io/Resize-picture-','แปลงและจัดการไฟล์งานออกแบบตามรูปแบบที่รองรับ','Convert and manage supported design file formats.','#fff1c0','#8c6214'],
 ['qr','QR Code Studio','Barcode & Label','barcode','qr','สร้าง QR Code จากลิงก์หรือข้อความ ส่งออก PNG และ SVG','Create QR codes from links or text, export PNG and SVG.','#e4e1f7','#6050a1'],
 ['image','Background Remover / Image Enhancer','Utilities','image','image','ลบพื้นหลังสีเรียบ ปรับความคมชัด สี และขยายภาพ','Remove solid backgrounds, adjust and upscale images.','#d3edf2','#246c81'],
 ['mockup','3D Mockup Studio','Packaging','bag','https://mockup-3d-box-studio.pages.dev/','สร้างภาพจำลองสินค้าและบรรจุภัณฑ์ในรูปแบบ 3D','Create 3D product and packaging mockups.','#d8eee3','#367c65']
].map(([id,title,category,icon,target,th,en,tint,ink])=>({id,title,category,icon,target,th,en,tint,ink}));
const builtins=tools.slice();
const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validUrl=v=>{try{const u=new URL(v);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}};
const customKey='dhas-custom-tools-v1';
function restoreCustom(){try{const rows=JSON.parse(localStorage.getItem(customKey)||'[]');if(!Array.isArray(rows))return;for(const x of rows){const cover=builtins.find(t=>t.id===x.cover),url=validUrl(x.target);if(!cover||!url||typeof x.id!=='string'||!/^local-[a-z0-9-]+$/.test(x.id)||typeof x.title!=='string')continue;tools.push({...cover,id:x.id,cover:cover.id,title:x.title.slice(0,100),target:url,category:['Customize','Packaging','Barcode & Label','Utilities','Other'].includes(x.category)?x.category:'Other',th:String(x.th||'').slice(0,300),en:String(x.th||'').slice(0,300),developer:String(x.developer||'').slice(0,100),custom:true});}}catch{}}
restoreCustom();
const KEY='dhas-design-tools-v1';
let state={query:'',category:'All',mode:'grid',favorites:[]};
try{const saved=JSON.parse(localStorage.getItem(KEY)||'null'); if(saved){state.mode=saved.mode==='list'?'list':'grid';state.favorites=Array.isArray(saved.favorites)?saved.favorites.filter(id=>tools.some(t=>t.id===id)):[];}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({mode:state.mode,favorites:state.favorites}));}catch{}};
export function filterTools(query='',category='All',favorites=[]){
 const q=query.trim().toLowerCase();
 return tools.filter(t=>(category==='All'||(category==='Favorites'?favorites.includes(t.id):category===t.category))&&[t.title,t.category,t.th,t.en,t.developer].join(' ').toLowerCase().includes(q));
}
const cats=['All','Customize','Packaging','Barcode & Label','Utilities','Other','Favorites'];
const labels=(th)=>th?['ทั้งหมด','Customize','Packaging','Barcode & Label','Utilities','อื่น ๆ','รายการโปรด']:cats;
const heart='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20.8 8.5c0 4.1-8.8 9.5-8.8 9.5S3.2 12.6 3.2 8.5a4.5 4.5 0 0 1 8.8-1.3 4.5 4.5 0 0 1 8.8 1.3Z"/></svg>';
const listIcon='<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><path d="M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1"/></svg>';
function cards(th,icon){
 return filterTools(state.query,state.category,state.favorites).map(t=>{
 const fav=state.favorites.includes(t.id), external=/^https?:/.test(t.target);
 const attrs=external?'href="'+escapeHtml(t.target)+'"'+(t.id==='barcode'&&!t.custom?' data-action="barcode-open" data-barcode-mode="single"':((t.custom||t.id==='mockup')?' target="_blank" rel="noopener noreferrer"':'')):'href="?view='+t.target+'" data-action="go-view" data-view="'+t.target+'"';
 return '<article class="dt-card" style="--dt-tint:'+t.tint+';--dt-ink:'+t.ink+'"><a class="dt-link" '+attrs+' aria-label="'+escapeHtml(t.title)+'"><div class="dt-cover"><img src="./assets/design-tools/'+(t.cover||t.id)+'.webp'+'" alt="" width="2048" height="1152" decoding="async"><span class="dt-cover-title" aria-hidden="true">'+escapeHtml(t.title)+'</span></div><div class="dt-copy"><span class="dt-icon">'+icon(t.icon,24)+'</span><div><h2>'+escapeHtml(t.title)+'</h2><p>'+escapeHtml(th?t.th:t.en)+(t.developer?'<small class="dt-developer">'+escapeHtml(t.developer)+'</small>':'')+'</p></div><span class="dt-arrow">'+icon('arrow',18)+'</span></div></a><button type="button" class="dt-favorite" data-dt-favorite="'+t.id+'" aria-label="'+(th?'รายการโปรด: ':'Favorite: ')+escapeHtml(t.title)+'" aria-pressed="'+fav+'">'+heart+'</button></article>';
 }).join('')||'<p class="dt-empty" role="status">'+(th?'ไม่พบเครื่องมือ ลองเปลี่ยนคำค้นหาหรือตัวกรอง':'No tools found. Try another search or filter.')+'</p>';
}
export function designToolsPage(language,icon,profile='Guest',{companyBarcode=false,barcodeReady=false}={}){
 const th=language==='th';
 return '<main class="dt-page content-page" data-design-tools><div class="dt-top"><div class="dt-brand"><img src="./assets/dhas-designpro-favicon.png" alt="" width="28" height="28"><strong>DHAS DESIGNPRO</strong><span>Smart Artwork Studio</span></div><div class="dt-top-actions"><button type="button" class="dt-add" data-dt-add>＋ '+(th?'เพิ่มเครื่องมือ':'Add tool')+'</button><button class="dt-account" data-action="go-view" data-view="profile">'+icon('user',18)+' '+(profile==='Admin-Demo'?'Guest (Admin-Demo)':profile==='Guest'?'Guest':th?'บัญชี Google':'Google profile')+'</button></div></div><div class="dt-main"><div class="dt-heading"><div><h1>Design Tools</h1><p>'+(th?'รวมเครื่องมือออกแบบและเตรียมงานผลิตไว้ในที่เดียว':'Design and print production tools in one place.')+'</p></div><label class="dt-search">'+icon('search',21)+'<input type="search" aria-label="'+(th?'ค้นหาเครื่องมือ':'Search tools')+'" placeholder="'+(th?'ค้นหาเครื่องมือ…':'Search tools…')+'"><kbd>/</kbd></label></div>'+ (companyBarcode&&!barcodeReady?'<section class="panel" data-barcode-entry-connect style="display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:12px 0;padding:12px 16px"><div><strong>Barcodezy · Company Workspace</strong><br><small data-barcode-ready>'+(barcodeReady?'พร้อมใช้งาน':'เชื่อมข้อมูลบริษัท')+'</small></div><button type="button" class="primary-btn" data-action="barcode-master">'+(th?'เชื่อม / จัดการ Master':'Connect / manage Master')+'</button></section>':'') +'<div class="dt-toolbar"><div class="dt-filters" role="group" aria-label="Category">'+cats.map((c,i)=>'<button type="button" data-dt-category="'+c+'" aria-pressed="'+(state.category===c)+'">'+labels(th)[i]+'</button>').join('')+'</div><div class="dt-mode" role="group" aria-label="Layout"><button type="button" data-dt-mode="grid" aria-label="Grid view" aria-pressed="'+(state.mode==='grid')+'">'+icon('dashboard',20)+'</button><button type="button" data-dt-mode="list" aria-label="List view" aria-pressed="'+(state.mode==='list')+'">'+listIcon+'</button></div></div><div class="dt-grid" data-mode="'+state.mode+'">'+cards(th,icon)+'</div></div></main>';
}
function openAdd(root,th,icon,refresh){
 const t=(a,b)=>th?a:b;
 const d=document.createElement('dialog');d.className='dt-add-dialog';
 d.innerHTML='<form class="dt-add-form"><header><h2>'+t('เพิ่มเครื่องมือ','Add tool')+'</h2><button type="button" data-close aria-label="Close">×</button></header><p>'+t('ข้อมูลที่บันทึกจะอยู่ในเบราว์เซอร์นี้เท่านั้น','Saved in this browser only.')+'</p><label>'+t('ชื่อเครื่องมือ','Tool name')+'<input name="title" required maxlength="100" placeholder="Logo Studio"></label><label>'+t('URL เว็บไซต์','Website URL')+'<input name="url" type="url" required placeholder="https://"></label><div class="dt-form-row"><label>'+t('ผู้พัฒนา','Developer')+'<input name="developer" maxlength="100"></label><label>'+t('หมวดหมู่','Category')+'<select name="category">'+['Customize','Packaging','Barcode & Label','Utilities','Other'].map(c=>'<option>'+c+'</option>').join('')+'</select></label></div><label>'+t('คำอธิบายสั้น ๆ','Short description')+'<textarea name="description" maxlength="300" rows="2"></textarea></label><fieldset><legend>'+t('ภาพปก','Cover')+'</legend><div class="dt-cover-options">'+builtins.map((c,i)=>'<label title="'+c.title+'"><input type="radio" name="cover" value="'+c.id+'" '+(i===0?'checked':'')+'><img src="./assets/design-tools/'+c.id+'.webp'+'" alt="'+c.title+'"></label>').join('')+'</div></fieldset><p role="alert" class="dt-add-error"></p><footer><button type="button" data-close>'+t('ยกเลิก','Cancel')+'</button><button class="dt-add" type="submit">'+t('บันทึก','Save')+'</button></footer></form>';
 root.append(d);d.addEventListener('close',()=>d.remove());d.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>d.close()));d.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.currentTarget),url=validUrl(f.get('url')),title=String(f.get('title')).trim(),cover=builtins.find(c=>c.id===f.get('cover')),err=d.querySelector('.dt-add-error');if(!url||!title||!cover){err.textContent=t('กรุณาระบุชื่อและ URL http/https ที่ถูกต้อง','Enter a valid name and HTTP(S) URL.');return;}const x={...cover,id:'local-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9),cover:cover.id,title,target:url,category:f.get('category'),developer:String(f.get('developer')).trim(),th:String(f.get('description')).trim(),en:String(f.get('description')).trim(),custom:true};try{localStorage.setItem(customKey,JSON.stringify([...tools.filter(c=>c.custom),x]));}catch{err.textContent=t('บันทึกไม่สำเร็จ','Could not save.');return;}tools.push(x);state.category='All';state.query='';root.querySelector('input[type=search]').value='';refresh();d.close();});d.showModal();
}
export function bindDesignTools(root,language,icon){
 if(!root)return;
 const input=root.querySelector('input'),grid=root.querySelector('.dt-grid'),th=language==='th';
 input.value=state.query;
 let observer;
 if(typeof IntersectionObserver==='function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  observer=new IntersectionObserver(entries=>{for(const entry of entries){if(!root.isConnected){observer.disconnect();return;}if(entry.isIntersecting){entry.target.classList.add('dt-revealed');observer.unobserve(entry.target);}}},{threshold:0.12});
  grid.querySelectorAll('.dt-card').forEach((card,i)=>{card.style.setProperty('--dt-delay',`${(i%3)*65}ms`);observer.observe(card);});
 }

 const refresh=()=>{observer?.disconnect();grid.dataset.mode=state.mode;grid.innerHTML=cards(th,icon);root.querySelectorAll('[data-dt-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.dtCategory===state.category)));root.querySelectorAll('[data-dt-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.dtMode===state.mode)));};
 input.addEventListener('input',()=>{state.query=input.value;refresh();});
 root.addEventListener('click',ev=>{
 if(ev.target.closest('[data-dt-add]')){openAdd(root,th,icon,refresh);return;}
 const f=ev.target.closest('[data-dt-favorite]'),c=ev.target.closest('[data-dt-category]'),m=ev.target.closest('[data-dt-mode]');
 if(f){const id=f.dataset.dtFavorite;state.favorites=state.favorites.includes(id)?state.favorites.filter(x=>x!==id):[...state.favorites,id];save();refresh();root.querySelector('[data-dt-favorite="'+id+'"]')?.focus();}
 if(c){state.category=c.dataset.dtCategory;refresh();}
 if(m){state.mode=m.dataset.dtMode;save();refresh();}
 });
}
