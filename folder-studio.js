import {FOLDER_MASTERS,SURFACES,MATERIALS,COLORS,newFolder,cleanFolderDraft,folderGeometry,folderChecks,artworkBox,num,round} from './folder-geometry.js';
import {importFolderAsset,getFolderAsset,dataURL} from './folder-assets.js';
import {folderSvg,folderPackage,boundsFor} from './folder-export.js';
import {downloadBlob,downloadText} from './exporter.js';
import {createFolder3D} from './folder-preview-3d.js';
import {currentLanguage} from './i18n.js';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tr=(th,en)=>currentLanguage()==='th'?th:en;
const tools=[['Material','palette'],['Upload Artwork','upload'],['Text','text'],['Logo','image'],['Pocket','bag'],['Spine Label','file'],['Hole & Eyelet','target'],['Mechanism','settings'],['Layers','layers'],['Dimension','ruler']];
const faceNames={outside:'ปกนอก / Outside',inside:'ปกใน / Inside',label:'ป้ายสัน / Spine Label','3d':'3D Preview'};
const steps=['เลือกสินค้าและใส่ข้อมูล','เลือกวัสดุและสี','จัดวางอาร์ตเวิร์ค','ตรวจแบบ / ส่งออก'];
const cache=new Map();
let cleanup=()=>{};
export function disposeFolder(){cleanup();cleanup=()=>{};cache.clear();}
export {cleanFolderDraft};
export function folderWorkspace(job,icon,picker){return `<main class="folder-workspace" data-folder-workspace><header class="folder-heading"><div><h1>Custom Folder Studio</h1><p>Smart Artwork Studio · ${tr('แฟ้มสั่งทำ','Custom folder')}</p></div>${picker}</header><div data-folder-content></div><p class="folder-status" data-folder-status role="status" aria-live="polite"></p></main>`;}
const field=(label,k,value,opts={})=>`<label class="folder-field"><span>${e(label)}</span><input data-folder-field="${k}" type="${opts.type||'number'}" ${opts.type==='text'?'maxlength="200"':`min="${opts.min??0}" max="${opts.max??1500}" step="${opts.step??.1}" inputmode="decimal"`} value="${e(value)}"></label>`;
const select=(label,k,value,options)=>`<label class="folder-field"><span>${e(label)}</span><select data-folder-field="${k}">${options.map(o=>{const [v,t]=Array.isArray(o)?o:[o,o];return `<option value="${e(v)}" ${v===value?'selected':''}>${e(t)}</option>`;}).join('')}</select></label>`;
const check=(label,k,value)=>`<label class="folder-check"><input type="checkbox" data-folder-field="${k}" ${value?'checked':''}>${e(label)}</label>`;
const btn=(action,label,extra='')=>`<button type="button" data-folder-action="${action}" ${extra}>${e(label)}</button>`;
export function initFolder(root,job,persist,icon){
 if(!root)return;
 const d=job.folderArtwork=cleanFolderDraft(job.folderArtwork||newFolder());
 const content=root.querySelector('[data-folder-content]'),status=root.querySelector('[data-folder-status]');
 let active=true,renderId=0,three=null,drag=null,materialTarget=null;
 cleanup=()=>{active=false;three?.dispose?.();};
 const save=(critical=true)=>{if(critical){job.customerApproved=false;job.ackNotes=false;job.modifiedAt=new Date().toISOString();}if(!persist())status.textContent=tr('บันทึกไม่สำเร็จ กรุณาสำรอง ZIP','Save failed; export a ZIP backup');};
 const face=()=>d.face==='3d'?'outside':d.face;
 const surface=()=>materialTarget||(d.face==='label'?'spine':d.face==='inside'?'inside':'outside');
 const selected=()=>d.art[face()].find(a=>a.id===d.selected)||d.components.find(c=>c.id===d.selected);
 const msg=t=>{status.textContent=t;};
 const bounds=()=>boundsFor(d,face());
 function fields(){
  const g=folderGeometry(d,face()),f=face(),a=selected(),s=d.surfaces[surface()];
  if(d.step===1)return `<h3>Product Master</h3>${select('รุ่น / Template','master',d.id,[...FOLDER_MASTERS.map(m=>[m.id,m.name]),['custom','Custom size']])}<div class="folder-fields">${['front','back','height','spine','hinge'].map((k,i)=>field(['ปกหน้า / Front','ปกหลัง / Back','สูง / Height','สัน / Spine','บานพับ / Hinge'][i]+' (mm)',k,d[k],{min:k==='hinge'?0:k==='spine'?1:20,max:k==='hinge'?50:k==='spine'?400:1500})).join('')}</div><p>Board: ${g.width} × ${g.height} mm</p>${check('ยืนยันขนาดและวัสดุจากฝ่ายผลิต / Verified master','verified',d.verified)}<p class="folder-note">Reference presets — ตรวจสอบกับแบบต้นฉบับก่อนผลิต</p><h3>Order Information</h3>${['customer','representative','po','ext'].map((k,i)=>field(['Customer Name','Representative','P.O.','EXT.'][i],'job.'+k,job[k],{type:'text'})).join('')}`;
  if(d.step===4){const issues=folderChecks(d);return `<h3>Quality Check</h3><ul class="folder-checks">${issues.map(i=>`<li data-level="${i.level}">${e(i.text)}</li>`).join('')||'<li>ผ่านการตรวจ Geometry เบื้องต้น</li>'}</ul><p class="folder-note">Preview / prepress handoff only. ZIP includes original-resolution SVG layout for supported sources; PDF/X-4, spot colour and ICC validation ยังไม่รับรอง</p>${btn('proof','Customer Proof · SVG')}${btn('print','Technical Sheet · Print / PDF')}${btn('package','Complete Package · ZIP')}${btn('cut','Technical Dieline · SVG')}`;}
  if(d.tool==='Material'||d.step===2)return `<h3>Material Properties</h3>${select('Target Surface','materialSurface',surface(),[['outside','Outside Cover'],['inside','Inside Cover'],['spine','Spine']])}${select('Material Type','surface.material',s.material,MATERIALS)}${field('Material Code','surface.code',s.code,{type:'text'})}${select('Finish','surface.finish',s.finish,['Matte','Gloss'])}${select('Process','surface.process',s.process,['No Printing','Silkscreen','Stamp Foil','Offset','Digital'])}<span>Colour Library · reference only</span><div class="folder-swatches">${COLORS.map(c=>`<button type="button" data-folder-action="colour" data-value="${c}" style="--swatch:${c}" aria-label="${c}" aria-pressed="${s.color===c}"></button>`).join('')}</div><label class="folder-field">Custom Colour <input data-folder-field="surface.color" type="color" value="${s.color}"></label>${check('Spine matches outside','linked',d.linked)}`;
  if(['Upload Artwork','Logo'].includes(d.tool))return `<h3>Artwork</h3><div class="folder-drop" data-folder-drop><strong>Drag & Drop</strong><small>PDF / AI (compatible) / SVG / PNG / JPG / WebP</small><input type="file" data-folder-file accept=".pdf,.ai,.svg,.png,.jpg,.jpeg,.webp,.tif,.tiff" multiple hidden>${btn('browse','Browse Files')}</div><p class="folder-note">Original bytes retained locally; backup ZIP includes original files.</p>${d.art[f].map(x=>btn('select',x.name,'data-id="'+e(x.id)+'" aria-pressed="'+(d.selected===x.id)+'"')).join('')}${a?.assetId?`<div class="folder-fields">${field('Width mm','obj.w',a.w,{min:.1})}${field('Height mm','obj.h',a.h,{min:.1})}${field('X mm','obj.x',a.x,{min:-1500})}${field('Y mm','obj.y',a.y,{min:-1500})}${field('Rotation °','obj.rotation',a.rotation,{min:-360,max:360})}</div>${check('Lock aspect ratio','obj.locked',a.locked)}${check('Full cover / check bleed','obj.full',a.full)}<div class="folder-actions">${['original','fit','fill'].map(x=>btn('placement',x,'data-value="'+x+'"')).join('')}${btn('original','Download original')}${btn('delete','Remove')}</div>`:''}`;
  if(d.tool==='Text')return `<h3>Text Artwork</h3>${field('ข้อความ / Text','text',d.text[f],{type:'text'})}<p class="folder-note">Review text only; outline fonts in prepress before final output.</p>`;
  if(d.tool==='Pocket')return `<h3>Pocket Component</h3>${btn('add-pocket','+ Add pocket')}${d.components.filter(x=>x.type==='pocket'&&x.face===f).map((x,i)=>btn('select','Pocket '+(i+1),'data-id="'+e(x.id)+'"')).join('')}${a?.type==='pocket'?`${select('Panel','obj.panel',a.panel,['front','back','spine'])}<div class="folder-fields">${['w','h','x','y','weld'].map(k=>field(k+' mm','obj.'+k,a[k],{min:['x','y'].includes(k)?-1500:0})).join('')}</div>${select('Opening side','obj.opening',a.opening,['top','right','bottom','left'])}${btn('add-notch','+ Circular notch')}${a.notches.map((n,i)=>`<div class="folder-notches">${select('Edge','notch.'+i+'.side',n.side,['top','right','bottom','left'])}${field('Ø mm','notch.'+i+'.d',n.d,{min:1,max:300})}${field('Position %','notch.'+i+'.pos',round(n.pos*100),{max:100,step:1})}${btn('remove-notch','Remove','data-index="'+i+'"')}</div>`).join('')}${btn('duplicate','Duplicate')}${btn('delete','Delete pocket')}`:''}`;
  if(d.tool==='Hole & Eyelet')return `<h3>Hole & Eyelet</h3>${btn('add-hole','+ Add hole')}${d.components.filter(x=>x.type==='hole').map((x,i)=>btn('select','Hole '+(i+1),'data-id="'+e(x.id)+'"')).join('')}${a?.type==='hole'?`${select('Panel','obj.panel',a.panel,['front','back','spine'])}${select('Eyelet','obj.eyelet',a.eyelet,['plain','silver','gold','black'])}<div class="folder-fields">${['d','rim','x','y'].map(k=>field(({d:'Hole Ø',rim:'Rim',x:'X',y:'Y'})[k]+' mm','obj.'+k,a[k],{min:0})).join('')}</div>${btn('duplicate','Duplicate')}${btn('delete','Delete hole')}`:''}`;
  if(d.tool==='Spine Label')return `<h3>Spine Label</h3>${check('Show label','label.enabled',d.label.enabled)}<div class="folder-fields">${['w','h','y','bleed'].map(k=>field(k+' mm','label.'+k,d.label[k])).join('')}</div>${field('ข้อความ / Text','labelText',d.text.label,{type:'text'})}${btn('label-upload','Upload label artwork')}`;
  if(d.tool==='Mechanism')return `<h3>Mechanism</h3>${check('Ring mechanism (reference)','mechanism',d.mechanism)}`;
  if(d.tool==='Layers')return `<h3>Layers</h3>${d.art[f].map(x=>`<div class="folder-layer">${btn('select',x.name,'data-id="'+e(x.id)+'"')}${btn('visibility',x.hidden?'Show':'Hide','data-id="'+e(x.id)+'"')}</div>`).join('')}${d.components.filter(c=>c.type==='hole'||c.face===f).map(c=>btn('select',c.type,'data-id="'+e(c.id)+'"')).join('')}`;
  return `<h3>Dimension & Bleed</h3>${check('Show guides','guides',d.guides)}${field('Outside bleed mm','bleed',d.bleed,{max:30})}${field('Outside wrap mm','wrap',d.wrap,{max:100})}${field('Inside bleed mm','innerBleed',d.innerBleed,{max:30})}${field('Inside wrap mm','innerWrap',d.innerWrap,{max:100})}<p>Artwork: ${g.artWidth} × ${g.artHeight} mm</p>`;
 }
 async function paint(){
  const token=++renderId;three?.dispose?.();three=null;
  const assets={};for(const f of SURFACES)for(const a of d.art[f]){try{if(!cache.has(a.assetId)){const v=await getFolderAsset(a.assetId);if(v?.preview)cache.set(a.assetId,await dataURL(v.preview));}if(cache.has(a.assetId))assets[a.assetId]=cache.get(a.assetId);}catch{}}
  if(!active||token!==renderId)return;
  const stage=content.querySelector('[data-folder-canvas]');if(!stage)return;
  if(d.face==='3d'){stage.innerHTML='<canvas data-folder-3d aria-label="Interactive 3D folder"></canvas><p>Loading 3D renderer…</p>';try{const instance=await createFolder3D(stage.querySelector('canvas'),d,assets);if(!active||token!==renderId){instance.dispose();return;}three=instance;stage.querySelector('p').textContent='Drag to rotate · reference geometry';}catch(err){if(active&&token===renderId)stage.querySelector('p').textContent='3D unavailable: '+err.message;}return;}
  stage.innerHTML=folderSvg(d,face(),assets,d.step===4?'proof':'editor',true);
  const missing=d.art[face()].filter(a=>!assets[a.assetId]);if(missing.length)msg('Original asset missing — re-upload: '+missing.map(a=>a.name).join(', '));
  const svg=stage.querySelector('svg'),obj=selected();if(obj&&svg&&d.step===3&&obj.type!=='hole'&&Number.isFinite(obj.w)&&!obj.hidden){const rect=document.createElementNS('http://www.w3.org/2000/svg','rect');for(const [k,v] of Object.entries({x:obj.x,y:obj.y,width:obj.w,height:obj.h,fill:'none',stroke:'#28b2e7','stroke-width':.8,'stroke-dasharray':'2 1','pointer-events':'none'}))rect.setAttribute(k,v);svg.append(rect);
   const handle=(x,y,kind,index)=>{const h=document.createElementNS('http://www.w3.org/2000/svg','circle');for(const [k,v] of Object.entries({cx:x,cy:y,r:2.4,fill:kind==='resize'?'#28b2e7':'#ffb348',stroke:'#fff','stroke-width':.5,'data-folder-handle':kind,'data-index':index,'data-folder-object':obj.id}))h.setAttribute(k,v);svg.append(h);};
   handle(obj.x+obj.w,obj.y+obj.h,'resize',0);
   if(obj.notches) obj.notches.forEach((n,i)=>{const x=n.side==='left'?obj.x+n.d/2:n.side==='right'?obj.x+obj.w-n.d/2:obj.x+obj.w*n.pos,y=n.side==='top'?obj.y+n.d/2:n.side==='bottom'?obj.y+obj.h-n.d/2:obj.y+obj.h*n.pos;handle(x,y,'notch',i);});
  }
 }
 function dimensionSummary(){const g=folderGeometry(d,face());return face()==='label'?`Label ${d.label.w} × ${d.label.h} mm · Bleed ${d.label.bleed} mm`:`Board ${g.width} × ${g.height} mm · Artwork ${g.artWidth} × ${g.artHeight} mm`;}
 function render(){if(!active)return;const g=folderGeometry(d,face());content.innerHTML=`<nav class="folder-steps" aria-label="Folder workflow">${steps.map((t,i)=>btn('step',`0${i+1} · ${tr(t,['Product','Material','Artwork','Review'][i])}`,'data-value="'+(i+1)+'" aria-current="'+(d.step===i+1?'step':'false')+'"')).join('')}</nav><div class="folder-views">${Object.entries(faceNames).map(([f,n])=>btn('face',n,'data-value="'+f+'" aria-pressed="'+(d.face===f)+'"')).join('')}</div><div class="folder-layout"><aside class="folder-tools" aria-label="Tools">${tools.map(([t,i])=>`<button type="button" data-folder-action="tool" data-value="${t}" aria-pressed="${d.tool===t}">${icon(i,18)||''}<span>${t}</span></button>`).join('')}</aside><section class="folder-stage"><div class="folder-stage-head"><strong>${d.face==='3d'?'Real-time 3D':'2D Technical Canvas'}</strong><span data-folder-dimension-summary>${dimensionSummary()}</span></div><div data-folder-canvas class="folder-canvas"></div>${d.face==='3d'?`<div class="folder-fields">${field('Angle °','angle',d.angle,{min:-180,max:180})}${field('Open °','open',d.open,{max:180})}${btn('snapshot','3D Snapshot · PNG')}</div>`:'<div class="folder-guide-key"><span>แดง · Bleed</span><span>ส้ม · Wrap</span><span>เขียว · Safe area</span></div>'}</section><aside class="folder-properties">${fields()}</aside></div><footer class="folder-footer"><span>mm · Original assets · Reference master</span>${btn('step','Quality Check','data-value="4"')}${d.step<4?btn('step','ถัดไป / Next','data-value="'+(d.step+1)+'"'):''}</footer>`;void paint();}
 const resetVerify=()=>{d.verified=false;};
 const update=()=>{save();render();};
 root.addEventListener('input',ev=>{const el=ev.target,k=el.dataset.folderField;if(el.type!=='number'||!['front','back','height','spine','hinge','wrap','bleed','innerWrap','innerBleed','label.w','label.h','label.bleed'].includes(k)||el.value===''||!el.validity.valid)return;const v=Number(el.value);if(k.startsWith('label.'))d.label[k.split('.')[1]]=v;else d[k]=v;const summary=content.querySelector('[data-folder-dimension-summary]');if(summary)summary.textContent=dimensionSummary();void paint();});
 root.addEventListener('change',ev=>{
  const el=ev.target,k=el.dataset.folderField;if(!k)return;let v=el.type==='checkbox'?el.checked:el.type==='number'?num(el.value,Number(el.min),Number(el.max),0):el.value;
  const a=selected();if(k==='master'){const m=FOLDER_MASTERS.find(x=>x.id===v);if(m)Object.assign(d,m);else{d.id='custom';d.name='Custom size';}resetVerify();}
  else if(k.startsWith('job.'))job[k.split('.')[1]]=v;
  else if(k==='materialSurface'){materialTarget=v;if(v!=='spine')d.face=v;}
  else if(k.startsWith('surface.')){const key=k.split('.')[1];d.surfaces[surface()][key]=v;if(d.linked&&surface()==='outside')d.surfaces.spine={...d.surfaces.outside};resetVerify();}
  else if(k==='linked'){d.linked=v;if(v)d.surfaces.spine={...d.surfaces.outside};}
  else if(k==='text')d.text[face()]=v;else if(k==='labelText')d.text.label=v;
  else if(k.startsWith('label.'))d.label[k.split('.')[1]]=v;
  else if(k.startsWith('obj.')&&a){const key=k.split('.')[1];if(key==='panel'&&a.type==='pocket'){const g=folderGeometry(d,face()),old=g.panels.find(p=>p.id===a.panel),next=g.panels.find(p=>p.id===v);a.x=next.x+Math.max(0,Math.min(next.w-a.w,a.x-old.x));}if(a.assetId&&a.locked&&key==='w')a.h=round(v*a.h/a.w);if(a.assetId&&a.locked&&key==='h')a.w=round(v*a.w/a.h);a[key]=v;}
  else if(k.startsWith('notch.')&&a?.notches){const [,i,key]=k.split('.');a.notches[i][key]=key==='pos'?v/100:v;}
  else if(k in d){d[k]=v;if(['front','back','height','spine','hinge','wrap','bleed','innerWrap','innerBleed'].includes(k)){d.id='custom';resetVerify();}}
  update();
 });
 async function upload(files){const f=face();if(!files.length)return;msg('Reading original artwork…');try{for(const file of files){const a=await importFolderAsset(file);if(!active)return;const box=artworkBox(a,boundsFor(d,f),'original');a.full=d.tool!=='Logo';d.art[f].push({...a,...box});d.selected=a.id;}msg('Original saved · '+files.length+' file(s)');update();}catch(err){msg(err.message);update();}}
 root.addEventListener('change',ev=>{if(ev.target.matches('[data-folder-file]'))void upload([...ev.target.files]);});
 root.addEventListener('dragover',ev=>{if(ev.dataTransfer?.types.includes('Files')){ev.preventDefault();ev.dataTransfer.dropEffect='copy';}});
 root.addEventListener('drop',ev=>{if(!ev.dataTransfer?.files.length)return;ev.preventDefault();d.step=3;d.tool='Upload Artwork';void upload([...ev.dataTransfer.files]);});
 root.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-folder-action]');if(!b)return;const action=b.dataset.folderAction,a=selected(),f=face(),g=folderGeometry(d,f);
  try{
   if(action==='step'){d.step=+b.dataset.value;if(d.step===2)d.tool='Material';}
   else if(action==='face'){d.face=b.dataset.value;materialTarget=null;d.selected='';}
   else if(action==='tool'){d.tool=b.dataset.value;d.step=3;if(d.tool==='Spine Label')d.face='label';else if(['Pocket','Hole & Eyelet','Mechanism'].includes(d.tool)&&!['outside','inside'].includes(d.face))d.face='outside';d.selected='';}
   else if(action==='colour'){d.surfaces[surface()].color=b.dataset.value;if(d.linked&&surface()==='outside')d.surfaces.spine={...d.surfaces.outside};resetVerify();}
   else if(action==='browse'){root.querySelector('[data-folder-file]').click();return;}
   else if(action==='label-upload'){d.label.enabled=true;d.face='label';d.tool='Upload Artwork';}
   else if(action==='select'){d.selected=b.dataset.id;}
   else if(action==='visibility'){const x=d.art[f].find(x=>x.id===b.dataset.id);if(x)x.hidden=!x.hidden;}
   else if(action==='placement'&&a?.assetId)Object.assign(a,artworkBox(a,bounds(),b.dataset.value));
   else if(action==='add-pocket'){const p=g.panels.find(p=>p.id==='front'),id=crypto.randomUUID(),w=Math.min(185,p.w-8),h=Math.min(170,g.height-10);d.components.push({id,type:'pocket',face:f,panel:'front',x:p.x+(p.w-w)/2,y:g.height-h-5,w,h,weld:3,opening:'top',notches:[{side:'top',pos:.5,d:25}]});d.selected=id;}
   else if(action==='add-hole'){const id=crypto.randomUUID();d.components.push({id,type:'hole',panel:'spine',face:'outside',x:g.spine/2,y:g.height*.85,d:Math.max(1,Math.min(25,g.spine-6)),rim:2,eyelet:'silver'});d.selected=id;}
   else if(action==='add-notch'&&a?.notches)a.notches.push({side:'top',pos:.5,d:25});
   else if(action==='remove-notch'&&a?.notches)a.notches.splice(+b.dataset.index,1);
   else if(action==='duplicate'&&a){const c=structuredClone(a);c.id=crypto.randomUUID();c.y+=5;(a.assetId?d.art[f]:d.components).push(c);d.selected=c.id;}
   else if(action==='delete'&&a){if(a.assetId)d.art[f]=d.art[f].filter(x=>x.id!==a.id);else d.components=d.components.filter(x=>x.id!==a.id);d.selected='';}
   else if(action==='snapshot'){if(!three)throw Error('3D renderer is not ready');const canvas=root.querySelector('[data-folder-3d]');const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));if(!blob)throw Error('Snapshot failed');downloadBlob(blob,'folder-3d-preview.png');return;}
   else if(action==='original'&&a?.assetId){const asset=await getFolderAsset(a.assetId);if(!asset)throw Error('Original missing');downloadBlob(asset.original,a.name);return;}
   else if(action==='proof'||action==='cut'){downloadText(folderSvg(d,f,Object.fromEntries(cache),action==='cut'?'cut':'proof'),f+'-'+action+'.svg');return;}
   else if(action==='package'){b.disabled=true;msg('Preparing original-file ZIP…');try{const p=await folderPackage(d,job);downloadBlob(p.blob,'folder-prepress-handoff.zip');msg('ZIP prepared · review-only');}finally{b.disabled=false;}return;}
   else if(action==='print'){const html=`<!doctype html><html><head><title>Custom Folder Technical Sheet</title><style>@page{size:A4 portrait;margin:12mm}body{font:13px Arial;color:#111}header{display:flex;gap:12px}header img{width:46px;height:auto;object-fit:contain}h1{font-size:22px;border:1px solid;padding:8px;flex:1}section{break-after:page}section:last-child{break-after:auto}svg{width:100%;height:auto;max-height:190mm}dl{display:grid;grid-template-columns:1fr 1fr;gap:8px}dt{font-weight:bold}dd{margin:0}</style></head><body>${SURFACES.filter(x=>x!=='label'||d.label.enabled).map(x=>`<section><header><img src="${new URL('./assets/dhas-designpro-logo.webp',document.baseURI).href}"><h1>ARTWORK FOR CUSTOM FOLDER · ${x.toUpperCase()}</h1></header><dl>${[['Customer',job.customer],['Representative',job.representative],['P.O.',job.po],['EXT.',job.ext],['Product',d.name],['Board',g.width+' × '+g.height+' mm'],['Artwork',folderGeometry(d,x).artWidth+' × '+folderGeometry(d,x).artHeight+' mm'],['Material',d.surfaces[x==='inside'?'inside':'outside'].material],['Colour process',d.surfaces[x==='inside'?'inside':'outside'].process]].map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl><p>REVIEW ONLY · not actual-size print · verify production master</p>${folderSvg(d,x,Object.fromEntries(cache),'editor')}</section>`).join('')}</body></html>`;const win=window.open('','_blank');if(!win)throw Error('Allow popups to print');win.document.write(html);win.document.close();win.focus();win.print();return;}
   update();
  }catch(err){msg(err.message);}
 });
 root.addEventListener('pointerdown',ev=>{const el=ev.target.closest('[data-folder-object]');if(!el||d.step!==3)return;const id=el.dataset.folderObject;d.selected=id;const a=selected();if(!a)return;const svg=el.closest('svg'),matrix=svg.getScreenCTM()?.inverse();if(!matrix)return;const p=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(matrix);drag={a,x:a.x,y:a.y,w:a.w,h:a.h,p,matrix,face:face(),kind:el.dataset.folderHandle||'move',index:+el.dataset.index,el};if(drag.kind==='notch')drag.n={...a.notches[drag.index]};ev.target.setPointerCapture?.(ev.pointerId);});
 root.addEventListener('pointermove',ev=>{if(!drag)return;const p=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(drag.matrix),a=drag.a;const dx=p.x-drag.p.x,dy=p.y-drag.p.y;
 if(drag.kind==='resize'){a.w=Math.max(1,round(drag.w+dx));a.h=Math.max(1,round(a.assetId&&a.locked?drag.h*a.w/drag.w:drag.h+dy));}
 else if(drag.kind==='notch'){const n=a.notches[drag.index],base=drag.n,horizontal=['top','bottom'].includes(n.side),len=horizontal?a.w:a.h,depth=horizontal?a.h:a.w;const inward=(n.side==='top'?dy:n.side==='bottom'?-dy:n.side==='left'?dx:-dx);n.d=round(Math.min(len,2*depth,Math.max(1,base.d+2*inward)));n.pos=Math.max(n.d/(2*len),Math.min(1-n.d/(2*len),base.pos+(horizontal?dx:dy)/len));}
 else{a.x=round(drag.x+dx*(a.type==='hole'&&drag.face==='inside'?-1:1));a.y=round(drag.y+dy);drag.el.setAttribute('transform','translate('+dx+' '+dy+')');}});
 root.addEventListener('pointerup',()=>{if(drag){drag=null;update();}});root.addEventListener('pointercancel',()=>{if(drag){drag=null;update();}});
 render();
}
