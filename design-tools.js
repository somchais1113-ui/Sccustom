const ROOT='https://barcodezyofficial.vercel.app/';
export const tools=[
 ['customize','Customize Studio','Customize','pen','editor','ออกแบบสินค้าสั่งทำ วางโลโก้และข้อความบนด้ามปากกา','Customize products, logos and text on pen barrels.','#f9d7e0','#b63057'],
 ['carton','Carton Studio','Packaging','bag',ROOT+'carton.html','สร้างแบบคลี่กล่องและออกแบบบรรจุภัณฑ์','Create carton dielines and packaging artwork.','#e6daf9','#7746b5'],
 ['barcode','Barcode Generator','Barcode & Label','barcode',ROOT+'barcode.html','สร้างบาร์โค้ดเดี่ยวหรือหลายรายการจากข้อมูล Excel','Generate single or batch barcodes from Excel.','#d8eafb','#235f9d'],
 ['template','Template Studio','Barcode & Label','layers',ROOT+'studio.html','แก้ไขข้อความ ราคา และบาร์โค้ดบนฉลาก จัดวาง A4 ขนาดจริง','Update label text, prices and barcodes; lay out at actual A4 size.','#fce3cf','#a45130'],
 ['sticker','Sticker Studio','Packaging','sticker',ROOT+'sticker.html','จัดแผ่นสติกเกอร์ แยก Artwork และ Die-cut สำหรับงานผลิต','Arrange sticker sheets, artwork and die-cut.','#d2f2e8','#197561'],
 ['converter','File Converter','Utilities','convert','converter','แปลงและจัดการไฟล์งานออกแบบตามรูปแบบที่รองรับ','Convert and manage supported design file formats.','#fff1c0','#8c6214'],
 ['qr','QR Code Studio','Barcode & Label','barcode','qr','สร้าง QR Code จากลิงก์หรือข้อความ ส่งออก PNG และ SVG','Create QR codes from links or text, export PNG and SVG.','#e4e1f7','#6050a1'],
 ['image','Background Remover / Image Enhancer','Utilities','image','image','ลบพื้นหลังสีเรียบ ปรับความคมชัด สี และขยายภาพ','Remove solid backgrounds, adjust and upscale images.','#d3edf2','#246c81']
].map(([id,title,category,icon,target,th,en,tint,ink])=>({id,title,category,icon,target,th,en,tint,ink}));
const KEY='dhas-design-tools-v1';
let state={query:'',category:'All',mode:'grid',favorites:[]};
try{const saved=JSON.parse(localStorage.getItem(KEY)||'null'); if(saved){state.mode=saved.mode==='list'?'list':'grid';state.favorites=Array.isArray(saved.favorites)?saved.favorites.filter(id=>tools.some(t=>t.id===id)):[];}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({mode:state.mode,favorites:state.favorites}));}catch{}};
export function filterTools(query='',category='All',favorites=[]){
 const q=query.trim().toLowerCase();
 return tools.filter(t=>(category==='All'||(category==='Favorites'?favorites.includes(t.id):category===t.category))&&[t.title,t.category,t.th,t.en].join(' ').toLowerCase().includes(q));
}
const cats=['All','Customize','Packaging','Barcode & Label','Utilities','Favorites'];
const labels=(th)=>th?['ทั้งหมด','Customize','Packaging','Barcode & Label','Utilities','รายการโปรด']:cats;
const heart='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20.8 8.5c0 4.1-8.8 9.5-8.8 9.5S3.2 12.6 3.2 8.5a4.5 4.5 0 0 1 8.8-1.3 4.5 4.5 0 0 1 8.8 1.3Z"/></svg>';
const listIcon='<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><path d="M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1"/></svg>';
function cards(th,icon){
 return filterTools(state.query,state.category,state.favorites).map(t=>{
 const fav=state.favorites.includes(t.id), external=t.target.startsWith('https:');
 const attrs=external?'href="'+t.target+'"':'href="?view='+t.target+'" data-action="go-view" data-view="'+t.target+'"';
 return '<article class="dt-card" style="--dt-tint:'+t.tint+';--dt-ink:'+t.ink+'"><a class="dt-link" '+attrs+' aria-label="'+t.title+'"><img src="./assets/design-tools/'+t.id+'.webp" alt="" width="2048" height="1152" decoding="async"><div class="dt-copy"><span class="dt-icon">'+icon(t.icon,24)+'</span><div><h2>'+t.title+'</h2><p>'+(th?t.th:t.en)+'</p></div><span class="dt-arrow">'+icon('arrow',18)+'</span></div></a><button type="button" class="dt-favorite" data-dt-favorite="'+t.id+'" aria-label="'+(th?'รายการโปรด: ':'Favorite: ')+t.title+'" aria-pressed="'+fav+'">'+heart+'</button></article>';
 }).join('')||'<p class="dt-empty" role="status">'+(th?'ไม่พบเครื่องมือ ลองเปลี่ยนคำค้นหาหรือตัวกรอง':'No tools found. Try another search or filter.')+'</p>';
}
export function designToolsPage(language,icon,profile='Guest'){
 const th=language==='th';
 return '<main class="dt-page content-page" data-design-tools><div class="dt-top"><div class="dt-brand"><img src="./assets/dhas-designpro-favicon.png" alt="" width="28" height="28"><strong>DHAS DESIGNPRO</strong><span>Smart Artwork Studio</span></div><button class="dt-account" data-action="go-view" data-view="profile">'+icon('user',18)+' '+(profile==='Guest'?'Guest':th?'บัญชี Google':'Google profile')+'</button></div><div class="dt-main"><div class="dt-heading"><div><h1>Design Tools <span aria-hidden="true">✦</span></h1><p>'+(th?'รวมเครื่องมือออกแบบและเตรียมงานผลิตไว้ในที่เดียว':'Design and print production tools in one place.')+'</p></div><label class="dt-search">'+icon('search',21)+'<input type="search" aria-label="'+(th?'ค้นหาเครื่องมือ':'Search tools')+'" placeholder="'+(th?'ค้นหาเครื่องมือ…':'Search tools…')+'"><kbd>/</kbd></label></div><div class="dt-toolbar"><div class="dt-filters" role="group" aria-label="Category">'+cats.map((c,i)=>'<button type="button" data-dt-category="'+c+'" aria-pressed="'+(state.category===c)+'">'+labels(th)[i]+'</button>').join('')+'</div><div class="dt-mode" role="group" aria-label="Layout"><button type="button" data-dt-mode="grid" aria-label="Grid view" aria-pressed="'+(state.mode==='grid')+'">'+icon('dashboard',20)+'</button><button type="button" data-dt-mode="list" aria-label="List view" aria-pressed="'+(state.mode==='list')+'">'+listIcon+'</button></div></div><div class="dt-grid" data-mode="'+state.mode+'">'+cards(th,icon)+'</div></div></main>';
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
 const f=ev.target.closest('[data-dt-favorite]'),c=ev.target.closest('[data-dt-category]'),m=ev.target.closest('[data-dt-mode]');
 if(f){const id=f.dataset.dtFavorite;state.favorites=state.favorites.includes(id)?state.favorites.filter(x=>x!==id):[...state.favorites,id];save();refresh();root.querySelector('[data-dt-favorite="'+id+'"]')?.focus();}
 if(c){state.category=c.dataset.dtCategory;refresh();}
 if(m){state.mode=m.dataset.dtMode;save();refresh();}
 });
}
