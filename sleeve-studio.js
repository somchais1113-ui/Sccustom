import {qualityPanel,updateQualityPanel,contrastRatio} from './quality-check.js';
import {outlineCatalogText} from './text-outline.js?v=20261214-sleeve-font01';
import {escapeHtml as e} from './data.js';
import {parseSafeSvg,fileFromInput} from './vector.js?v=20261214-sleeve-font01';
import {downloadBlob,downloadText} from './exporter.js?v=20261214-brand-sheet01';
import {BRANDS,brandLogos,brandLogoForJob} from './brand-logos.js?v=20261214-brand-sheet01';
import {bindFileDrop,fileDropOverlay,uploadIcon} from './file-drop.js?v=20261215-packaging01';
import {createSleevePreview,sleeveView} from './sleeve-preview-3d.js?v=20261215-packaging01';
import {openSleeveProof,sleeveProofMarkup} from './sleeve-proof.js?v=20261215-sleeve-integrated';

const KEY='sccustom-sleeve-v1';
const stocks=['อาร์ตการ์ด','กระดาษคราฟต์','กระดาษปอนด์','กระดาษรีไซเคิล','กระดาษพิเศษ'];
const textures=['เรียบด้าน','เรียบเงา','ลายผิว','ไม่เคลือบ'];
const initial={length:167,width:58,height:34,bleed:3,glue:12,style:'wrap',artWidth:167,artHeight:126,offsetX:0,offsetY:0,mode:'CMYK',c:100,m:59,y:0,k:52,pms:'',spotPreview:'#003a66',stock:stocks[0],texture:textures[0],stockCode:'',gsm:250,art:null};
const round=n=>Math.round(n*100)/100;
let releasePreview;
const clamp=(value,min,max,fallback)=>value===''||!Number.isFinite(+value)?fallback:round(Math.min(max,Math.max(min,+value)));

export function cleanSleeveDraft(draft){
  if(!draft||typeof draft!=='object')return undefined;
  const clean={...initial};
  for(const [key,value] of Object.entries(initial)){
    if(typeof value==='number'&&Number.isFinite(draft[key]))clean[key]=draft[key];
    if(typeof value==='string'&&typeof draft[key]==='string')clean[key]=draft[key].slice(0,160);
  }
  for(const key of ['brandId','customer','representative','po','ext','process','pmsPalette']){
    if(typeof draft[key]==='string')clean[key]=draft[key].slice(0,160);
  }
  const art=draft.art;
  if(typeof art?.name==='string'){
    const name=art.name.slice(0,255);
    if(typeof art.markup==='string'&&art.markup.length<=3_500_000){
      if(!/^[0-9eE., +\-]+$/.test(String(art.viewBox)))throw Error('SVG viewBox ไม่ถูกต้อง');
      const {markup,viewBox}=parseSafeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${art.viewBox}">${art.markup}</svg>`,{maxColors:Infinity});
      clean.art={name,markup,viewBox};
    }else if(typeof art.data==='string'&&art.data.length<=3_500_000&&/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(art.data)){
      clean.art={name,data:art.data};
    }
  }
  clean.faces={};
  for(const id of Object.keys(FACE_NAMES)){
    const value=draft.faces?.[id];if(!value||typeof value!=='object')continue;
    const face={};
    for(const key of ['logoWidth','logoHeight','logoX','logoY','textHeight','textX','textY']){
      if(Number.isFinite(value[key]))face[key]=clamp(value[key],-1500,1500,0);
    }
    if(typeof value.text==='string')face.text=value.text.slice(0,120).replace(/[\r\n]/g,' ');
    if(/^#[a-f0-9]{6}$/i.test(value.textColor||''))face.textColor=value.textColor;
    if(value.logo)face.logo=cleanSleeveDraft({art:value.logo}).art||null;
    if(value.textOutline&&value.textOutline.text===face.text){
      const art=cleanSleeveDraft({art:value.textOutline}).art;
      if(art?.markup)face.textOutline={...art,text:face.text};
    }
    clean.faces[id]=face;
  }
  return clean;
}

export function adoptLegacySleeve(job,persist,brandId){
  if(job.sleeveArtwork)return persist();
  let existing;
  try{existing=cleanSleeveDraft(JSON.parse(localStorage.getItem(KEY)||'null'));}catch{}
  if(existing||brandId)job.sleeveArtwork={...existing,brandId:existing?.brandId??brandId};
  const saved=persist();
  if(existing&&saved){
    try{localStorage.removeItem(KEY);}catch{}
  }
  return saved;
}

export function sleeveGeometry(spec){
  const length=clamp(spec.length,1,1500,167), width=clamp(spec.width,1,1500,58), height=clamp(spec.height,1,1500,34);
  const bleed=clamp(spec.bleed,0,20,3), glue=spec.style==='sleeve'?clamp(spec.glue,2,length/2<2?2:Math.min(length/2,50),12):0;
  const sections=[['side-a',height],['front',width],['side-b',height]];
  if(glue)sections.push(['back',width],['glue',glue]);
  let y=0;
  const panels=sections.map(([id,h])=>{const panel={id,y,h};y=round(y+h);return panel;});
  return {length,width,height,bleed,glue,panels,netHeight:y,canvasWidth:round(length+2*bleed),canvasHeight:round(y+2*bleed)};
}

const FACE_NAMES={'side-a':'ด้านข้าง A',front:'ด้านหน้า', 'side-b':'ด้านข้าง B',back:'ด้านหลัง'};
const facePanels=g=>g.panels.filter(p=>p.id!=='glue');
export function sleeveFaceState(spec,panel){
  const L=sleeveGeometry(spec).length,H=panel.h;
  return {logo:null,logoWidth:round(L*.48),logoHeight:round(H*.48),logoX:0,logoY:0,text:'',textHeight:round(Math.min(8,H*.20)),textX:0,textY:round(H*.34),textColor:'#ffffff',...spec.faces?.[panel.id]};
}
function boxFor(L,H,w,h,x,y){
  w=clamp(w,.1,L,L*.48);h=clamp(h,.1,H,H*.48);
  x=clamp(x,-(L-w)/2,(L-w)/2,0);y=clamp(y,-(H-h)/2,(H-h)/2,0);
  return {x:round((L-w)/2+x),y:round((H-h)/2+y),w,h,offsetX:x,offsetY:y};
}
export function sleeveFaceLayout(spec,panel){
  const g=sleeveGeometry(spec),f=sleeveFaceState(spec,panel),L=g.length,H=panel.h;
  const logo=boxFor(L,H,f.logoWidth,f.logoHeight,f.logoX,f.logoY);
  const vb=String(f.textOutline?.viewBox||'').split(/[ ,]+/).map(Number);
  const outlined=f.textOutline?.markup&&f.textOutline.text===f.text&&vb.length===4&&vb[2]>0&&vb[3]>0;
  const textH=clamp(f.textHeight,.1,H,5);
  const width=outlined?vb[2]/vb[3]*textH:Math.max(textH,[...f.text].length*textH*.65);
  const scale=Math.min(1,L/width),text=boxFor(L,H,width*scale,textH*scale,f.textX,f.textY);
  return {f,logo,text,outlined};
}
function faceArtMarkup(spec,g){
  return facePanels(g).map(panel=>{
    const {f,logo,text,outlined}=sleeveFaceLayout(spec,panel);
    if(!f.logo&&!f.text)return '';
    const logoBounds=`x="${logo.x}" y="${logo.y}" width="${logo.w}" height="${logo.h}" preserveAspectRatio="xMidYMid meet"`;
    const image=f.logo?(f.logo.markup?`<svg ${logoBounds} viewBox="${e(f.logo.viewBox)}" overflow="hidden">${f.logo.markup}</svg>`:`<image ${logoBounds} href="${e(f.logo.data)}"/>`):'';
    const color=/^#[a-f0-9]{6}$/i.test(f.textColor)?f.textColor:'#ffffff';
    const lettering=!f.text?'':outlined?`<svg x="${text.x}" y="${text.y}" width="${text.w}" height="${text.h}" viewBox="${e(f.textOutline.viewBox)}" preserveAspectRatio="xMidYMid meet">${f.textOutline.markup.replace(/fill="[^"]*"/g,'fill="'+color+'"')}</svg>`:
      `<text x="${text.x+text.w/2}" y="${text.y+text.h/2}" text-anchor="middle" dominant-baseline="central" font-family="Arial,Tahoma,sans-serif" font-size="${text.h}" font-weight="700" fill="${color}">${e(f.text)}</text>`;
    return `<svg data-panel-art="${panel.id}" x="0" y="${panel.y}" width="${g.length}" height="${panel.h}" viewBox="0 0 ${g.length} ${panel.h}" overflow="hidden">${image}${lettering}</svg>`;
  }).join('');
}
export function sleeveQuality(spec){
  const g=sleeveGeometry(spec),panels=facePanels(g),items=panels.map(p=>({p,...sleeveFaceLayout(spec,p)})),populated=items.filter(i=>i.f.logo||i.f.text);
  const hasArt=!!spec.art||populated.length>0,rects=populated.flatMap(i=>[...(i.f.logo?[{p:i.p,r:i.logo}]:[]),...(i.f.text?[{p:i.p,r:i.text}]:[])]);
  const clearance=rects.length?Math.min(...rects.map(({p,r})=>Math.min(r.x,r.y,g.length-r.x-r.w,p.h-r.y-r.h))):null;
  const overlaps=populated.some(({f,logo:a,text:b})=>f.logo&&f.text&&a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h);
  const liveText=items.some(i=>i.f.text&&!i.outlined),raster=items.some(i=>i.f.logo&&!i.f.logo.markup)||!!spec.art&&!spec.art.markup;
  const ratios=items.filter(i=>i.f.text).map(i=>contrastRatio(i.f.textColor,displayColor(spec))).filter(x=>x!==null);
  const low=ratios.length?Math.min(...ratios):null;
  return [
    {name:'Artwork',state:hasArt?'pass':'fail',detail:hasArt?`${populated.length} ด้านมี Logo/Text แยก${spec.art?' + ภาพแบบคลี่':''}`:'ยังไม่ได้วาง Artwork'},
    {name:'Safe Zone / Edge QA',state:clearance===null?'unknown':clearance>=2?'pass':'warn',detail:clearance===null?'รูปแบบคลี่ต้องตรวจขอบด้วยตา':`ระยะถึงขอบด้านต่ำสุด ${Math.max(0,clearance).toFixed(2)} mm · เกณฑ์เตือนทดลอง 2 mm`},
    {name:'Logo / Text',state:!populated.length?'unknown':overlaps?'warn':'pass',detail:overlaps?'กรอบ Logo และ Text ซ้อนกันบางด้าน · ตรวจด้วยตา':'ไม่พบกรอบ Logo และ Text ซ้อนกัน'},
    {name:'Bleed',state:g.bleed>=3?'pass':'warn',detail:`ตัดตก ${g.bleed} mm · ยืนยันกับโรงพิมพ์`},
    {name:'Contrast',state:low===null||spec.art?'unknown':low>=3?'pass':'warn',detail:low===null||spec.art?'ตรวจสีบนภาพจริง':`ประมาณ ${low.toFixed(1)}:1 จากสีพื้นและข้อความ`},
    {name:'ไฟล์ผลิต',state:!hasArt?'unknown':liveText||raster?'warn':'pass',detail:liveText?'แปลงข้อความแต่ละด้านเป็น Outline ก่อนส่ง SVG ผลิต':raster?'ตรวจความละเอียด Raster / separations':'องค์ประกอบเป็นเวกเตอร์ · ตรวจแยกสีและวัสดุอีกครั้ง'},
  ];
}
export function sleeveHasLiveText(spec){
  return facePanels(sleeveGeometry(spec)).some(p=>{const v=sleeveFaceLayout(spec,p);return v.f.text&&!v.outlined;});
}
function channels(spec){return ['c','m','y','k'].map(key=>clamp(spec[key],0,100,0));}
function displayColor(spec){
  if(spec.mode==='PMS')return /^#[a-f0-9]{6}$/i.test(spec.spotPreview)?spec.spotPreview:initial.spotPreview;
  const [c,m,y,k]=channels(spec).map(n=>n/100);
  return '#'+[c,m,y].map(n=>Math.round(255*(1-n)*(1-k)).toString(16).padStart(2,'0')).join('');
}
export function printSpec(spec){
  const g=sleeveGeometry(spec);
  return {type:spec.style==='sleeve'?'four-panel-sleeve':'three-panel-wrap',units:'mm',dimensions:{width:g.width,length:g.length,height:g.height},flat:{width:g.length,height:g.netHeight,bleed:g.bleed,glue:g.glue,panels:g.panels},artwork:{width:+spec.artWidth,height:+spec.artHeight,offsetX:+spec.offsetX,offsetY:+spec.offsetY,file:spec.art?.name||null,faces:facePanels(g).map(panel=>{const {f,logo,text,outlined}=sleeveFaceLayout(spec,panel);return {id:panel.id,logo:f.logo?.name||null,logoRect:logo,text:f.text,textRect:text,outlined,textColor:f.textColor};})},color:spec.mode==='PMS'?{mode:'PMS',references:spec.pms.split(/[,\n]+/).map(v=>v.trim()).filter(Boolean),preview:displayColor(spec)}:{mode:'CMYK',percent:channels(spec),preview:displayColor(spec)},paper:{type:spec.stock,texture:spec.texture,code:spec.stockCode,weightGsm:+spec.gsm},review:'Confirm fit, stock grain, fold compensation, bleed and ink separations with the printer.'};
}
function background(spec,g){
  const {length,netHeight,bleed:b,glue}=g;
  const height=round(netHeight-glue+b+(glue?0:b));
  let content=`<rect x="${-b}" y="${-b}" width="${round(length+2*b)}" height="${height}" fill="${displayColor(spec)}"/>`;
  if(!spec.art)return content;
  const {art}=spec;
  const w=clamp(spec.artWidth,.1,10000,length),h=clamp(spec.artHeight,.1,10000,netHeight);
  const x=round((length-w)/2+clamp(spec.offsetX,-10000,10000,0));
  const y=round((netHeight-glue-h)/2+clamp(spec.offsetY,-10000,10000,0));
  const bounds=`x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"`;
  content+=art.markup?`<svg ${bounds} viewBox="${e(art.viewBox)}" overflow="hidden">${art.markup}</svg>`:`<image ${bounds} href="${e(art.data)}"/>`;
  return `<defs><clipPath id="work-area"><rect x="${-b}" y="${-b}" width="${round(length+2*b)}" height="${height}"/></clipPath></defs><g clip-path="url(#work-area)">${content}</g>`;
}

export function sleeveSvg(spec,preview=false,texture=false,editor=null){
  const g=sleeveGeometry(spec),{length,netHeight,bleed:b,glue}=g;
  const margin=preview===true?26:preview||0,x=round(-b-margin),y=round(-b-margin);
  const w=round(g.canvasWidth+2*margin),h=round(g.canvasHeight+2*margin);
  const seam=glue?g.panels.at(-1).y:netHeight, taper=glue?Math.min(glue,length/6)/2:0;
  const cut=glue?`M 0 0 H ${length} V ${seam} L ${round(length-taper)} ${netHeight} H ${round(taper)} L 0 ${seam} Z`:`M 0 0 H ${length} V ${netHeight} H 0 Z`;
  const folds=g.panels.slice(1).map(p=>`<path d="M 0 ${p.y} H ${length}"/>`).join('');
  const dimensions=preview?`<g fill="#293b53" font-family="Arial,sans-serif" font-size="5" text-anchor="middle"><text x="${length/2}" y="-7">${length} mm</text>${g.panels.map(p=>`<text transform="translate(-7 ${p.y+p.h/2}) rotate(-90)">${p.id==='glue'?'Glue ':''}${p.h} mm</text>`).join('')}</g>`:'';
  const selection=editor?`<g id="EditorOverlay">${facePanels(g).map(p=>`<rect data-sleeve-face-target="${p.id}" x="0" y="${p.y}" width="${length}" height="${p.h}" fill="${p.id===editor.selected?'#50a4ff18':'transparent'}" stroke="${p.id===editor.selected?'#50a4ff':'transparent'}" stroke-width=".8" style="cursor:pointer"/>${editor.guide?`<rect x="${Math.min(2,length*.1)}" y="${p.y+Math.min(2,p.h*.1)}" width="${length-2*Math.min(2,length*.1)}" height="${p.h-2*Math.min(2,p.h*.1)}" fill="none" stroke="#ffd33d" stroke-width=".45" stroke-dasharray="2 1" pointer-events="none"/>`:''}`).join('')}</g>`:'';
  const guides=texture?'':`<g id="Crease" fill="none" stroke="#e33d43" stroke-width=".28" stroke-dasharray="2 1">${folds}</g><path id="Cut" d="${cut}" fill="none" stroke="#ea3d61" stroke-width=".28"/>`;
  const textureScale=1400/Math.max(w,h);
  const sizeAttr=texture?`width="${Math.max(1,round(w*textureScale))}" height="${Math.max(1,round(h*textureScale))}"`:`width="${w}mm" height="${h}mm"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" ${sizeAttr} viewBox="${x} ${y} ${w} ${h}"><title>SCCUSTOM Sleeve Dieline 1:1</title><metadata>${e(JSON.stringify(printSpec(spec)))}</metadata>${preview?`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>`:''}<g id="Artwork">${background(spec,g)}${faceArtMarkup(spec,g)}</g>${guides}${dimensions}${selection}</svg>`;
}

function imageOf(src){
  return new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>resolve(image);
    image.onerror=()=>reject(Error('เปิดภาพอาร์ตเวิร์คไม่ได้'));
    image.src=src;
  });
}
const svgImage=markup=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup);

async function renderSleeve(canvas,spec,texture){
  const g=sleeveGeometry(spec), {length:L,width:W,height:H,bleed:b}=g;
  const ctx=canvas.getContext('2d');
  const px=canvas.width,py=canvas.height;
  ctx.setTransform(1,0,0,1,0,0);
  const backdrop=ctx.createLinearGradient(0,0,0,py);
  backdrop.addColorStop(0,'#f5f8fc');backdrop.addColorStop(1,'#e5ecf2');
  ctx.fillStyle=backdrop;ctx.fillRect(0,0,px,py);
  const size=Math.min(px*.78/(L+W),py*.63/(H+.42*(L+W)));
  const a=[L*size,-L*size*.40],c=[W*size,W*size*.40],d=[0,H*size];
  const origin=[(px-a[0]-c[0])/2,py/2-(c[1]+a[1]+d[1])/2];
  const add=(p,q)=>[p[0]+q[0],p[1]+q[1]];
  const plus=(p,q,r)=>add(add(p,q),r);
  ctx.save();
  ctx.globalAlpha=.18;ctx.filter='blur(22px)';ctx.fillStyle='#132b4d';
  ctx.beginPath();ctx.ellipse(px*.53,py*.70,(a[0]+c[0])*.51,py*.065,-.12,0,Math.PI*2);ctx.fill();
  ctx.restore();
  const srcX=texture.naturalWidth*b/g.canvasWidth, srcW=texture.naturalWidth*L/g.canvasWidth;
  function face(p,u,v,panel,shade){
    ctx.save();
    ctx.setTransform(u[0],u[1],v[0],v[1],p[0],p[1]);
    ctx.fillStyle=displayColor(spec);ctx.fillRect(0,0,1,1);
    if(panel){
      const srcY=texture.naturalHeight*(panel.y+b)/g.canvasHeight,srcH=texture.naturalHeight*panel.h/g.canvasHeight;
      ctx.drawImage(texture,srcX,srcY,srcW,srcH,0,0,1,1);
    }
    ctx.fillStyle=shade;ctx.fillRect(0,0,1,1);
    if(panel&&spec.texture==='เรียบเงา'){
      const glare=ctx.createLinearGradient(0,0,1,1);
      glare.addColorStop(0,'#ffffff00');glare.addColorStop(.34,'#ffffff32');glare.addColorStop(.47,'#ffffff00');
      ctx.fillStyle=glare;ctx.fillRect(0,0,1,1);
    }
    if(panel&&spec.texture==='ลายผิว'){
      ctx.fillStyle='#ffffff28';
      for(let i=0;i<430;i++)ctx.fillRect((i*127%431)/431,(i*313%433)/433,.003,.003);
    }
    ctx.restore();
    ctx.strokeStyle='rgba(18,39,59,.18)';ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...add(p,u));ctx.lineTo(...plus(p,u,v));ctx.lineTo(...add(p,v));ctx.closePath();ctx.stroke();
  }
  face(origin,a,c,g.panels[1],'rgba(255,255,255,.09)');
  face(add(origin,c),a,d,g.panels[2],spec.texture==='เรียบเงา'?'rgba(0,0,0,.13)':'rgba(0,0,0,.22)');
  face(origin,c,d,null,'#cbd5e1');
  face(add(origin,[c[0]*.04,c[1]*.04+d[1]*.06]),[c[0]*.92,c[1]*.92],[0,d[1]*.88],null,'#eef1f5');
}

const field=(key,label,min,max,step,value)=>`<label>${label}<input data-sleeve-field="${key}" type="number" min="${min}" max="${max}" step="${step}" value="${e(value)}"></label>`;
const select=(key,values,value)=>`<select data-sleeve-field="${key}">${values.map(([id,name])=>`<option value="${e(id)}"${value===id?' selected':''}>${e(name)}</option>`).join('')}</select>`;

const input=(key,label,value='',options='')=>`<label>${label}<input data-sleeve-field="${key}" value="${e(value)}" ${options}></label>`;
const cameraViews=[['angle','มุม 3D'],['front','ด้านข้าง'],['top','ด้านบน'],['end','ด้านปลาย']];
const colorPalette=spec=>String(spec.pmsPalette||'').match(/#[a-f0-9]{6}\b/gi)||[];

function proofMetadata(state,job={}){
  return {
    brandId:state.brandId??brandLogoForJob(job)?.id??'sccustom',
    customer:state.customer??job.customer??'',
    representative:state.representative??job.representative??'',
    po:state.po??job.po??'',
    ext:state.ext??job.ext??'',
    process:state.process||'Offset',
    jobId:job.id||'',
  };
}

function exportCard(icon,{format,type,symbol,title,subtitle,disabled=false}){
  return `<button type="button" class="action-card export-card export-card--${type}" data-sleeve-export="${format}" ${disabled?'disabled':''}>
    <span class="export-icon-badge">${icon(symbol,21)}</span><span><b>${title}</b><small>${subtitle}</small></span>
  </button>`;
}

export function sleeveWorkspace(job,icon,methodControl){
  const state={...initial,...job.sleeveArtwork};
  const proof=proofMetadata(state,job);
  return `<main class="content-page production-addon sleeve-workspace" data-sleeve-workspace>
  <div class="addon-heading sleeve-heading"><h1>ปลอกสวมกล่อง</h1>${methodControl}</div>
  <div class="review-stage sleeve-layout">
    <section class="panel template-preview sleeve-document">
      <header class="template-header">
        <span><strong>ตัวอย่างเอกสาร</strong><small>Artwork Document Preview</small></span>
        <span class="preview-only-badge">${icon('eye',13)} Preview only</span>
      </header>
      <section class="sleeve-face-editor" aria-label="จัดวางอาร์ตเวิร์กแยกตามด้าน">
        <header><h2>จัดวาง Logo / Text แต่ละด้าน</h2><span data-sleeve-selected-size></span></header>
        <div class="sleeve-face-tabs" data-sleeve-face-tabs role="group" aria-label="เลือกด้าน"></div>
        <div class="sleeve-face-grid">
          <div class="sleeve-face-diagram" data-sleeve-face-diagram></div>
          <div class="sleeve-face-controls" data-sleeve-face-controls></div>
        </div>
        <p class="small-footnote">เลือกด้านจากแบบคลี่หรือปุ่มด้านบน · แถบกาวไม่ใช่พื้นที่พิมพ์ · แบบคลี่ทั้งแผ่นที่อัปโหลดเดิมยังอยู่ด้านล่างเลเยอร์</p>
      </section>
      <div class="sleeve-sheet-frame" data-sleeve-sheet-frame>
        <iframe title="ตัวอย่างใบปรู๊ฟปลอกสวมกล่อง A4" data-sleeve-sheet sandbox tabindex="-1"></iframe>
      </div>
      <p class="preview-print-note">แบบคลี่และขนาดจริงอยู่ใน PDF พิมพ์ที่ 100% / Actual Size</p>
    </section>
    <aside class="review-grid sleeve-sidebar" aria-label="ตรวจแบบและส่งออกปลอกสวมกล่อง">
    <section class="panel addon-preview sleeve-render">
        <header><div><h2>พรีวิว 3D</h2><p data-sleeve-render-note>กำลังเปิดพรีวิว 3D</p></div>
          <div class="sleeve-camera" data-sleeve-camera hidden role="group" aria-label="ปรับการซูม">
            <button type="button" data-sleeve-zoom="out" aria-label="ซูมออก">−</button><output data-sleeve-zoom-label>100%</output><button type="button" data-sleeve-zoom="in" aria-label="ซูมเข้า">+</button>
          </div></header>
        <canvas data-sleeve-3d width="1600" height="1000" role="img" aria-label="ภาพจำลองปลอกสวมกล่อง 3D"></canvas>
        <div class="sleeve-camera sleeve-angles" data-sleeve-angles hidden role="group" aria-label="มุมกล้อง">
          ${cameraViews.map(([id,label])=>`<button type="button" data-sleeve-view="${id}" aria-pressed="${id==='angle'}">${label}</button>`).join('')}
          <button class="sleeve-reset-view" type="button" data-sleeve-view="reset">รีเซ็ตมุม</button>
        </div>
    </section>
      <section class="panel approval-panel sleeve-summary">
        <h2>ตรวจแบบก่อนส่ง</h2>
        ${qualityPanel(sleeveQuality(state),{scope:'sleeve'})}
        <div class="review-metrics">
          <span>${icon('ruler',15)} <output data-sleeve-net></output></span>
          <span>${icon('layers',15)} <output data-sleeve-structure></output></span>
        </div>
        <div class="sleeve-art-drop" data-sleeve-drop>
          <input data-sleeve-art type="file" accept=".svg,.png,.jpg,.jpeg,.webp" hidden>
          <span class="sleeve-upload-icon">${uploadIcon}</span>
          <div><strong>ลากอาร์ตเวิร์กมาวาง</strong><small data-sleeve-filename>SVG · PNG · JPEG · WebP</small></div>
          <button type="button" class="outline-btn small" data-sleeve-pick>เลือกไฟล์</button>
        </div>
        <p data-sleeve-status class="addon-status" role="status"></p>
      </section>
      <section class="panel output-panel sleeve-output">
        <h3>Export</h3>
        <div class="export-card-grid" role="group" aria-label="ไฟล์ตรวจแบบและนำเสนอ">
          ${exportCard(icon,{format:'draft',type:'draft-pdf',symbol:'file',title:'Draft PDF',subtitle:'A4 · ฉบับร่าง'})}
          ${exportCard(icon,{format:'png',type:'draft-png',symbol:'image',title:'3D Preview PNG',subtitle:'ภาพมุมปัจจุบัน',disabled:true})}
          ${exportCard(icon,{format:'pdf',type:'proof',symbol:'file',title:'Customer Proof PDF',subtitle:'A4 · ใบปรู๊ฟส่งลูกค้า'})}
        </div>
        <section class="production-options" aria-label="ไฟล์สำหรับฝ่ายผลิต">
          <h4>ไฟล์สำหรับฝ่ายผลิต</h4>
          <div class="export-card-grid">
            ${exportCard(icon,{format:'svg',type:'svg',symbol:'layers',title:'Production SVG 1:1',subtitle:'แบบคลี่ · เส้นตัดและพับ'})}
            ${exportCard(icon,{format:'spec',type:'spec',symbol:'file',title:'Production Spec JSON',subtitle:'ขนาด · หมึก · กระดาษ'})}
          </div>
        </section>
      </section>
      <section class="panel addon-controls sleeve-controls" aria-label="ตั้งค่าปลอกสวม">
        <h2>ตั้งค่าปลอกสวม</h2>
      <details class="sleeve-section sleeve-settings-size" data-sleeve-dimensions><summary>${icon('ruler',16)} ขนาดและโครงสร้าง</summary><div class="sleeve-settings">
        <div class="addon-fields addon-three">${field('width','กว้าง (mm)',1,1500,.1,state.width)}${field('length','ยาว (mm)',1,1500,.1,state.length)}${field('height','สูง (mm)',1,1500,.1,state.height)}</div>
        <label>รูปแบบ${select('style',[['wrap','ปกคลุม 3 ด้าน'],['sleeve','ปลอกสวม 4 ด้าน + แถบกาว']],state.style)}</label>
        <div class="addon-fields">${field('bleed','ตัดตก (mm)',0,20,.1,state.bleed)}<div data-sleeve-glue>${field('glue','แถบกาว (mm)',2,50,.1,state.glue)}</div></div>
      </div></details>
      <details class="sleeve-section sleeve-settings-stock"><summary>${icon('layers',16)} สีและกระดาษ</summary><div class="sleeve-settings">
        <label>ระบบสี${select('mode',[['CMYK','CMYK'],['PMS','PMS (Pantone)']],state.mode)}</label>
        <div class="addon-fields addon-four" data-sleeve-cmyk>${['c','m','y','k'].map(k=>field(k,k.toUpperCase()+' %',0,100,1,state[k])).join('')}</div>
        <div class="sleeve-settings" data-sleeve-pms>
          <div class="addon-fields">${input('pms','รหัส PMS',state.pms,'placeholder="654 C, 185 C" maxlength="160"')}
          <label>สีพื้นบนจอ<input type="color" data-sleeve-field="spotPreview" value="${displayColor({...state,mode:'PMS'})}"></label></div>
          ${input('pmsPalette','สีตัวอย่าง HEX ตามลำดับ (ถ้ามี)',state.pmsPalette,'placeholder="#003A66, #EB0029" maxlength="160"')}
        </div>
        <div class="addon-fields"><label>ชนิดกระดาษ${select('stock',stocks.map(v=>[v,v]),state.stock)}</label><label>เนื้อกระดาษ${select('texture',textures.map(v=>[v,v]),state.texture)}</label>
        ${input('stockCode','โค้ดกระดาษ',state.stockCode,'maxlength="80"')}${field('gsm','แกรมกระดาษ (g/m²)',30,1000,1,state.gsm)}</div>
      </div></details>
      <details class="sleeve-section sleeve-settings-proof" data-sleeve-proof-fields><summary>${icon('file',16)} ข้อมูลใบปรู๊ฟลูกค้า</summary><div class="sleeve-settings">
        <label>แบรนด์${select('brandId',BRANDS.map(brand=>[brand.id,brand.name]),proof.brandId)}</label>
        ${input('customer','ชื่อลูกค้า',proof.customer,'maxlength="120"')}
        ${input('representative','ผู้ขอใช้บริการ',proof.representative,'maxlength="120"')}
        <div class="addon-fields">${input('po','P.O.#',proof.po,'maxlength="45"')}${input('ext','EXT.#',proof.ext,'maxlength="45"')}</div>
        ${input('process','ระบบการพิมพ์',proof.process,'placeholder="เช่น Offset, UV, Digital" maxlength="35"')}
      </div></details>
        <details class="sleeve-section sleeve-placement" data-sleeve-placement hidden><summary>${icon('image',16)} ปรับขนาดและตำแหน่งอาร์ตเวิร์ก</summary>
          <div class="sleeve-settings"><div class="addon-fields addon-four">
            ${field('artWidth','กว้าง (mm)',.1,10000,.1,state.artWidth)}${field('artHeight','สูง (mm)',.1,10000,.1,state.artHeight)}
            ${field('offsetX','ซ้าย / ขวา (mm)',-10000,10000,.1,state.offsetX)}${field('offsetY','ขึ้น / ลง (mm)',-10000,10000,.1,state.offsetY)}
          </div><div class="addon-actions"><button type="button" class="outline-btn small" data-sleeve-fit>พอดีกับแบบคลี่</button><button type="button" class="outline-btn small" data-sleeve-remove>ลบอาร์ตเวิร์ก</button></div></div>
        </details>
      </section>
    </aside>
  </div>
  ${fileDropOverlay('ปล่อยไฟล์เพื่อวางอาร์ตเวิร์ก')}
  </main>`;
}

export function disposeSleeve(){
  releasePreview?.();
  releasePreview=null;
}

export function initSleeve(root,job,persist){
  if(!root)return;
  let state={...initial,...job.sleeveArtwork};
  let selectedFace='front',showGuide=false,squint=false,faceRevision=0;
  const get=selector=>root.querySelector(selector);
  const canvas=get('[data-sleeve-3d]'),status=get('[data-sleeve-status]');
  const png=get('[data-sleeve-export="png"]'),note=get('[data-sleeve-render-note]');
  const changesRequiringRender=new Set(['length','width','height','bleed','glue','style','artWidth','artHeight','offsetX','offsetY','mode','c','m','y','k','spotPreview','stock','texture']);
  const preview=get('[data-sleeve-sheet]'),previewFrame=get('[data-sleeve-sheet-frame]');
  const resizePreview=()=>previewFrame.style.setProperty('--sleeve-sheet-scale',previewFrame.clientWidth/preview.offsetWidth);
  const observer=new ResizeObserver(resizePreview);
  observer.observe(previewFrame);
  let renderer,renderSource,drag,frame;
  let generation=0,assetChange=0,disposed=false;
  let view=sleeveView('angle'),selectedView='angle';
  releasePreview=()=>{
    disposed=true;
    if(frame)cancelAnimationFrame(frame);
    observer.disconnect();
    renderer?.dispose();
  };
  function save(){
    job.sleeveArtwork=state;
    job.modifiedAt=new Date().toISOString();
    status.textContent=persist()?'':'บันทึกร่างในเบราว์เซอร์ไม่ได้ โปรดส่งออกแบบก่อนปิดหน้า';
  }
  function paint(){
    if(frame)return;
    frame=requestAnimationFrame(()=>{
      frame=null;
      if(renderer&&renderSource)renderer.draw(view);
      get('[data-sleeve-zoom-label]').value=Math.round(view.zoom*100)+'%';
      root.querySelectorAll('[data-sleeve-view][aria-pressed]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.sleeveView===selectedView)));
    });
  }
  function proofPlan(){
    const metadata=proofMetadata(state,job);
    return {metadata,logo:brandLogos.get(metadata.brandId),artwork:svgImage(sleeveSvg(state,11)),spec:printSpec(state),palette:colorPalette(state)};
  }
  function updateDocument(){
    preview.srcdoc=sleeveProofMarkup(proofPlan(),'preview');
  }
  function faceEditor(rebuild=true){
    const g=sleeveGeometry(state),panels=facePanels(g);
    if(!panels.some(p=>p.id===selectedFace))selectedFace='front';
    const panel=panels.find(p=>p.id===selectedFace),{f,logo,text,outlined}=sleeveFaceLayout(state,panel);
    get('[data-sleeve-selected-size]').textContent=FACE_NAMES[selectedFace]+' · '+g.length+' × '+panel.h+' mm';
    get('[data-sleeve-face-tabs]').innerHTML=panels.map(p=>`<button type="button" data-sleeve-face="${p.id}" aria-pressed="${p.id===selectedFace}">${FACE_NAMES[p.id]}${state.faces?.[p.id]?.logo||state.faces?.[p.id]?.text?' •':''}</button>`).join('');
    const diagram=get('[data-sleeve-face-diagram]');
    diagram.innerHTML=sleeveSvg(state,11,false,{selected:selectedFace,guide:showGuide});
    diagram.classList.toggle('show-quality-squint',squint);
    if(!rebuild){
      const controls=get('[data-sleeve-face-controls]');
      const outline=controls.querySelector('[data-face-outline]');
      const remove=controls.querySelector('[data-face-remove-text]');
      const note=controls.querySelector('[data-face-outline-note]');
      if(outline){outline.disabled=!f.text.trim();outline.textContent=outlined?'Outline แล้ว · แปลงใหม่':'แปลง Text เป็น Outline';}
      if(remove)remove.disabled=!f.text;
      if(note)note.textContent=outlined?'เวกเตอร์ที่บันทึกแล้ว':'Preview ฟอนต์ระบบ · ต้อง Outline ก่อน SVG ผลิต';
      return;
    }
    const num=(key,label,value,min,max)=>`<label>${label}<input type="number" data-face-field="${key}" value="${value}" min="${min}" max="${max}" step=".1"></label>`;
    get('[data-sleeve-face-controls]').innerHTML=`<h3>${FACE_NAMES[selectedFace]}</h3>
      <div class="face-object-group"><b>Logo</b><input type="file" data-face-logo-input accept=".svg,.png,.jpg,.jpeg,.webp" hidden><button type="button" class="outline-btn" data-face-logo-pick>${f.logo?'เปลี่ยนไฟล์โลโก้':'เลือกไฟล์โลโก้'}</button><small>${e(f.logo?.name||'SVG / PNG / JPEG / WebP')}</small>
      ${f.logo?`<div class="addon-fields">${num('logoWidth','กว้าง (mm)',logo.w,.1,g.length)}${num('logoHeight','สูง (mm)',logo.h,.1,panel.h)}${num('logoX','เลื่อน X (mm)',logo.offsetX,-g.length,g.length)}${num('logoY','เลื่อน Y (mm)',logo.offsetY,-panel.h,panel.h)}</div><button type="button" class="text-link" data-face-remove-logo>ลบ Logo ด้านนี้</button>`:''}</div>
      <div class="face-object-group"><b>Text</b><label>ข้อความ<input type="text" data-face-field="text" maxlength="120" value="${e(f.text)}" placeholder="พิมพ์ข้อความ"></label><div class="addon-fields">${num('textHeight','สูง (mm)',f.textHeight,.1,panel.h)}<label>สีข้อความ<input type="color" data-face-field="textColor" value="${e(f.textColor)}"></label>${num('textX','เลื่อน X (mm)',text.offsetX,-g.length,g.length)}${num('textY','เลื่อน Y (mm)',text.offsetY,-panel.h,panel.h)}</div>
      <button type="button" class="outline-btn small" data-face-outline ${f.text?'':'disabled'}>${outlined?'Outline แล้ว · แปลงใหม่':'แปลง Text เป็น Outline'}</button><small data-face-outline-note>${outlined?'เวกเตอร์ที่บันทึกแล้ว':'Preview ฟอนต์ระบบ · ต้อง Outline ก่อน SVG ผลิต'}</small><button type="button" class="text-link" data-face-remove-text ${f.text?'':'disabled'}>ลบ Text ด้านนี้</button></div>`;
  }
  function patchFace(id,patch,rebuild=true){
    const panel=facePanels(sleeveGeometry(state)).find(p=>p.id===id);if(!panel)return;
    state={...state,faces:{...state.faces,[id]:{...sleeveFaceState(state,panel),...patch}}};
    faceRevision++;save();update(rebuild);
  }
  async function readFaceLogo(file,id){
    if(!file)return;
    const token=++assetChange;
    try{
      if(file.size>2_500_000)throw Error('ไฟล์โลโก้ต้องไม่เกิน 2.5 MB');
      let art;
      if(/\.svg$/i.test(file.name)){
        const {markup,viewBox}=parseSafeSvg(await file.text(),{maxColors:Infinity});art={name:file.name,markup,viewBox};
      }else{
        if(!/\.(png|jpe?g|webp)$/i.test(file.name))throw Error('รองรับ SVG, PNG, JPEG และ WebP');
        const data=await fileFromInput(file);await imageOf(data);art={name:file.name,data};
      }
      if(token===assetChange&&!disposed)patchFace(id,{logo:art});
    }catch(error){if(!disposed)status.textContent=error.message;}
  }
  function update(rebuild=true){
    const snapshot=state,g=sleeveGeometry(snapshot),seq=++generation;
    png.disabled=true;
    get('[data-sleeve-glue]').hidden=!g.glue;
    get('[data-sleeve-cmyk]').hidden=snapshot.mode!=='CMYK';
    get('[data-sleeve-pms]').hidden=snapshot.mode!=='PMS';
    get('[data-sleeve-placement]').hidden=!snapshot.art;
    get('[data-sleeve-filename]').textContent=snapshot.art?.name||'SVG · PNG · JPEG · WebP';
    get('[data-sleeve-net]').textContent=`${g.length} × ${g.netHeight} mm · ตัดตก ${g.bleed} mm`;
    get('[data-sleeve-structure]').textContent=g.glue?'4 ด้าน + แถบกาว':'3 ด้าน';
    faceEditor(rebuild);updateQualityPanel(get('[data-quality-scope="sleeve"]'),sleeveQuality(snapshot));
    updateDocument();
    void imageOf(svgImage(sleeveSvg(snapshot,false,true))).then(async image=>{
      if(seq!==generation||disposed)return;
      renderSource={image,g,snapshot};
      if(renderer){renderer.update(image,g,snapshot,displayColor(snapshot));renderer.draw(view);}
      else await renderSleeve(canvas,snapshot,image);
      if(seq===generation&&!disposed)png.disabled=false;
    }).catch(error=>{if(seq===generation&&!disposed)status.textContent=error.message;});
  }
  function fit(){
    const g=sleeveGeometry(state);
    state={...state,artWidth:g.canvasWidth,artHeight:round(g.netHeight-g.glue+g.bleed+(g.glue?0:g.bleed)),offsetX:0,offsetY:g.glue?-g.bleed/2:0};
    for(const key of ['artWidth','artHeight','offsetX','offsetY'])get(`[data-sleeve-field="${key}"]`).value=state[key];
  }
  async function addArtwork(files){
    if(files.length!==1){if(files.length>1)status.textContent='เลือกอาร์ตเวิร์กแบบคลี่ครั้งละหนึ่งไฟล์';return;}
    const [file]=files,seq=++assetChange;
    try{
      if(file.size>2_500_000)throw Error('ไฟล์อาร์ตเวิร์กต้องไม่เกิน 2.5 MB');
      let art;
      if(/\.svg$/i.test(file.name)){
        const {markup,viewBox}=parseSafeSvg(await file.text(),{maxColors:Infinity});
        art={name:file.name,markup,viewBox};
      }else{
        if(!/^image\/(png|jpeg|webp)$/.test(file.type)&&!/\.(png|jpe?g|webp)$/i.test(file.name))throw Error('รองรับ SVG, PNG, JPEG และ WebP');
        const data=await fileFromInput(file);await imageOf(data);art={name:file.name,data};
      }
      if(seq!==assetChange||disposed)return;
      state={...state,art};fit();save();update();
    }catch(error){if(seq===assetChange&&!disposed)status.textContent=error.message;}
  }
  bindFileDrop(root,{zone:get('[data-sleeve-drop]'),input:get('[data-sleeve-art]'),pick:get('[data-sleeve-pick]'),onFiles:(files,event)=>{
    const target=event?.target?.closest?.('[data-sleeve-face-target]');
    if(event?.target?.closest?.('.sleeve-face-editor')){
      if(files.length!==1){status.textContent='เลือกโลโก้ครั้งละหนึ่งไฟล์';return;}
      if(target)selectedFace=target.dataset.sleeveFaceTarget;
      void readFaceLogo(files[0],selectedFace);
    }else void addArtwork(files);
  }});
  root.addEventListener('change',event=>{
    const target=event.target,key=target.dataset.sleeveField;
    if(target.matches('[data-face-logo-input]')){void readFaceLogo(target.files[0],selectedFace);return;}
    if(target.matches('[data-quality-guide],[data-quality-squint]')){
      if(target.matches('[data-quality-guide]'))showGuide=target.checked;else squint=target.checked;
      faceEditor(false);return;
    }
    if(target.dataset.faceField){
      const field=target.dataset.faceField;
      const value=target.type==='number'?clamp(target.value,+target.min,+target.max,0):target.value;
      patchFace(selectedFace,{[field]:value,...(field==='text'?{textOutline:null}:{})},false);
      if(target.type==='number'){
        const panel=facePanels(sleeveGeometry(state)).find(p=>p.id===selectedFace),{logo,text}=sleeveFaceLayout(state,panel);
        const normalized={logoWidth:logo.w,logoHeight:logo.h,logoX:logo.offsetX,logoY:logo.offsetY,textHeight:text.h,textX:text.offsetX,textY:text.offsetY};
        if(field in normalized)target.value=normalized[field];
      }
      return;
    }
    if(!key)return;
    const value=target.type==='number'?clamp(target.value,+target.min,+target.max,state[key]):target.value;
    state={...state,[key]:value};
    if(target.type==='number')target.value=value;
    save();
    if(changesRequiringRender.has(key))update();
    else updateDocument();
  });
  root.addEventListener('click',async event=>{
    const face=event.target.closest('[data-sleeve-face-target]');
    if(face){selectedFace=face.dataset.sleeveFaceTarget;faceEditor();return;}
    const button=event.target.closest('button');
    if(!button)return;
    if(button.dataset.sleeveFace){selectedFace=button.dataset.sleeveFace;faceEditor();return;}
    if(button.matches('[data-face-logo-pick]')){get('[data-face-logo-input]').click();return;}
    if(button.matches('[data-face-remove-logo]')){assetChange++;patchFace(selectedFace,{logo:null});return;}
    if(button.matches('[data-face-remove-text]')){patchFace(selectedFace,{text:'',textOutline:null});return;}
    if(button.matches('[data-sleeve-quality-center]')){const p=facePanels(sleeveGeometry(state)).find(p=>p.id===selectedFace),{f,logo,text}=sleeveFaceLayout(state,p);
      const both=f.logo&&f.text;
      patchFace(selectedFace,{logoX:0,logoY:both?-p.h*.22:0,textX:0,textY:both?p.h*.27:0,...(both?{logoHeight:Math.min(logo.h,p.h*.38),textHeight:Math.min(text.h,p.h*.26)}:{})});return;}
    if(button.matches('[data-face-outline]')){
      const panel=facePanels(sleeveGeometry(state)).find(p=>p.id===selectedFace),id=selectedFace,revision=faceRevision;
      const f=sleeveFaceState(state,panel);if(!f.text.trim())return;
      button.disabled=true;status.textContent='กำลังแปลงข้อความเป็น Outline…';
      try{
        const outline=await outlineCatalogText({family:'Prompt',weight:700,text:f.text});
        if(!disposed&&revision===faceRevision)patchFace(id,{textOutline:{name:'Outlined text',text:f.text,markup:outline.markup,viewBox:outline.viewBox}});
      }catch(error){status.textContent=error.message;}finally{button.disabled=false;}
      return;
    }
    if(button.matches('[data-sleeve-fit]')){fit();save();update();}
    if(button.matches('[data-sleeve-remove]')){assetChange++;state={...state,art:null};save();update();}
    const format=button.dataset.sleeveExport;
    if(format==='svg'){if(sleeveHasLiveText(state)){status.textContent='กรุณาแปลง Text ทุกด้านเป็น Outline ก่อนส่งออก Production SVG';return;}downloadText(sleeveSvg(state),'SCCUSTOM-sleeve-1to1.svg');}
    if(format==='spec')downloadText(JSON.stringify(printSpec(state),null,2),'SCCUSTOM-sleeve-spec.json','application/json');
    if(format==='pdf'||format==='draft'){
      try{openSleeveProof(proofPlan(),format==='draft'?'draft':'customer');}
      catch(error){status.textContent=error.message;}
    }
    if(format==='png'&&!png.disabled)canvas.toBlob(blob=>{
      if(blob)downloadBlob(blob,'SCCUSTOM-sleeve-3D.png');else status.textContent='ส่งออกภาพ 3D ไม่สำเร็จ';
    },'image/png');
    const angle=button.dataset.sleeveView;
    if(angle){
      selectedView=angle==='reset'?'angle':angle;
      view={...sleeveView(selectedView),zoom:angle==='reset'?1:view.zoom};
      paint();
    }
    const zoom=button.dataset.sleeveZoom;
    if(zoom){
      view={...view,zoom:clamp(view.zoom+(zoom==='in'?.15:-.15),.55,2.2,1)};
      paint();
    }
  });
  canvas.addEventListener('pointerdown',event=>{
    if(!renderer||event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    selectedView='';
    view={...view,azimuth:view.azimuth+(event.clientX-drag.x)*.009,elevation:clamp(view.elevation+(event.clientY-drag.y)*.008,-1.27,1.56,.46)};
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    paint();
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  update();
  void createSleevePreview(canvas).then(preview=>{
    if(disposed){preview.dispose();return;}
    renderer=preview;
    if(renderSource){
      const {image,g,snapshot}=renderSource;
      renderer.update(image,g,snapshot,displayColor(snapshot));
      renderer.draw(view);
    }
    canvas.classList.add('is-orbitable');
    get('[data-sleeve-camera]').hidden=false;
    get('[data-sleeve-angles]').hidden=false;
    note.textContent='ลากภาพเพื่อหมุน หรือเลือกมุมกล้อง';
  }).catch(()=>{
    if(!disposed)note.textContent='แสดงภาพมุม 3D คงที่';
  });
}
