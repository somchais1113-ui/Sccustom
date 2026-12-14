import {escapeHtml as e} from './data.js';
import {parseSafeSvg,fileFromInput} from './vector.js?v=20261214-sleeve-font01';
import {downloadBlob,downloadText} from './exporter.js?v=20261214-brand-sheet01';

const KEY='sccustom-sleeve-v1';
const stocks=['อาร์ตการ์ด','กระดาษคราฟต์','กระดาษปอนด์','กระดาษรีไซเคิล','กระดาษพิเศษ'];
const textures=['เรียบด้าน','เรียบเงา','ลายผิว','ไม่เคลือบ'];
const initial={length:167,width:58,height:34,bleed:3,glue:12,style:'wrap',artWidth:167,artHeight:126,offsetX:0,offsetY:0,mode:'CMYK',c:100,m:59,y:0,k:52,pms:'',spotPreview:'#003a66',stock:stocks[0],texture:textures[0],stockCode:'',gsm:250,art:null};
const round=n=>Math.round(n*100)/100;
let state={...initial};
try{state={...state,...JSON.parse(localStorage.getItem(KEY)||'null')};}catch{}
let activeGeneration=0;
const clamp=(value,min,max,fallback)=>value===''||!Number.isFinite(+value)?fallback:round(Math.min(max,Math.max(min,+value)));

export function sleeveGeometry(spec){
  const length=clamp(spec.length,1,1500,167), width=clamp(spec.width,1,1500,58), height=clamp(spec.height,1,1500,34);
  const bleed=clamp(spec.bleed,0,20,3), glue=spec.style==='sleeve'?clamp(spec.glue,2,length/2<2?2:Math.min(length/2,50),12):0;
  const sections=[['side-a',height],['front',width],['side-b',height]];
  if(glue)sections.push(['back',width],['glue',glue]);
  let y=0;
  const panels=sections.map(([id,h])=>{const panel={id,y,h};y=round(y+h);return panel;});
  return {length,width,height,bleed,glue,panels,netHeight:y,canvasWidth:round(length+2*bleed),canvasHeight:round(y+2*bleed)};
}

function channels(spec){return ['c','m','y','k'].map(key=>clamp(spec[key],0,100,0));}
function displayColor(spec){
  if(spec.mode==='PMS')return /^#[a-f0-9]{6}$/i.test(spec.spotPreview)?spec.spotPreview:initial.spotPreview;
  const [c,m,y,k]=channels(spec).map(n=>n/100);
  return '#'+[c,m,y].map(n=>Math.round(255*(1-n)*(1-k)).toString(16).padStart(2,'0')).join('');
}
function printSpec(spec){
  const g=sleeveGeometry(spec);
  return {type:spec.style==='sleeve'?'four-panel-sleeve':'three-panel-wrap',units:'mm',dimensions:{width:g.width,length:g.length,height:g.height},flat:{width:g.length,height:g.netHeight,bleed:g.bleed,glue:g.glue,panels:g.panels},artwork:{width:+spec.artWidth,height:+spec.artHeight,offsetX:+spec.offsetX,offsetY:+spec.offsetY,file:spec.art?.name||null},color:spec.mode==='PMS'?{mode:'PMS',references:spec.pms.split(/[,\n]+/).map(v=>v.trim()).filter(Boolean),preview:displayColor(spec)}:{mode:'CMYK',percent:channels(spec),preview:displayColor(spec)},paper:{type:spec.stock,texture:spec.texture,code:spec.stockCode,weightGsm:+spec.gsm},review:'Confirm fit, stock grain, fold compensation, bleed and ink separations with the printer.'};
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

export function sleeveSvg(spec,preview=false,texture=false){
  const g=sleeveGeometry(spec),{length,netHeight,bleed:b,glue}=g;
  const margin=preview?26:0,x=round(-b-margin),y=round(-b-margin);
  const w=round(g.canvasWidth+2*margin),h=round(g.canvasHeight+2*margin);
  const seam=glue?g.panels.at(-1).y:netHeight, taper=glue?Math.min(glue,length/6)/2:0;
  const cut=glue?`M 0 0 H ${length} V ${seam} L ${round(length-taper)} ${netHeight} H ${round(taper)} L 0 ${seam} Z`:`M 0 0 H ${length} V ${netHeight} H 0 Z`;
  const folds=g.panels.slice(1).map(p=>`<path d="M 0 ${p.y} H ${length}"/>`).join('');
  const dimensions=preview?`<g fill="#293b53" font-family="Arial,sans-serif" font-size="5" text-anchor="middle"><text x="${length/2}" y="-10">${length} mm</text>${g.panels.map(p=>`<text transform="translate(-9 ${p.y+p.h/2}) rotate(-90)">${p.id==='glue'?'Glue ':''}${p.h} mm</text>`).join('')}</g>`:'';
  const guides=texture?'':`<g id="Crease" fill="none" stroke="#e33d43" stroke-width=".28" stroke-dasharray="2 1">${folds}</g><path id="Cut" d="${cut}" fill="none" stroke="#ea3d61" stroke-width=".28"/>`;
  const textureScale=1400/Math.max(w,h);
  const sizeAttr=texture?`width="${Math.max(1,round(w*textureScale))}" height="${Math.max(1,round(h*textureScale))}"`:`width="${w}mm" height="${h}mm"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" ${sizeAttr} viewBox="${x} ${y} ${w} ${h}"><title>SCCUSTOM Sleeve Dieline 1:1</title><metadata>${e(JSON.stringify(printSpec(spec)))}</metadata>${preview?`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>`:''}<g id="Artwork">${background(spec,g)}</g>${guides}${dimensions}</svg>`;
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

export async function renderSleeve(canvas,spec){
  const g=sleeveGeometry(spec), {length:L,width:W,height:H,bleed:b}=g;
  const texture=await imageOf(svgImage(sleeveSvg(spec,false,true)));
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

export function sleeveWorkspace(){
  return `<main class="content-page production-addon sleeve-workspace" data-sleeve-workspace>
  <div class="addon-heading"><div><h1>ปลอกสวมกล่อง</h1><p>กำหนดขนาดแบบคลี่ วางอาร์ตเวิร์ก และตรวจภาพประกอบก่อนส่งโรงพิมพ์</p></div>
  <div class="addon-actions"><button type="button" class="outline-btn" data-sleeve-export="svg">SVG แบบคลี่ 1:1</button><button type="button" class="outline-btn" data-sleeve-export="spec">สเปก JSON</button><button type="button" class="primary-btn" data-sleeve-export="png">PNG ภาพ 3D</button></div></div>
  <div class="addon-workspace">
    <section class="panel addon-controls" aria-label="สเปกปลอกสวม">
      <h2>ขนาดกล่อง (mm)</h2>
      <div class="addon-fields addon-three">${field('width','กว้าง',1,1500,.1,state.width)}${field('length','ยาว',1,1500,.1,state.length)}${field('height','สูง',1,1500,.1,state.height)}</div>
      <label>โครงสร้าง${select('style',[['wrap','ปกคลุม 3 ด้าน'],['sleeve','ปลอกสวม 4 ด้าน + แถบกาว']],state.style)}</label>
      <div class="addon-fields">${field('bleed','ตัดตก (mm)',0,20,.1,state.bleed)}<div data-sleeve-glue>${field('glue','แถบกาว (mm)',2,50,.1,state.glue)}</div></div>
      <div class="addon-rule"></div><h2>อาร์ตเวิร์ก</h2>
      <label>ไฟล์อาร์ตเวิร์กแบบคลี่ <input data-sleeve-art type="file" accept=".svg,.png,.jpg,.jpeg,.webp"></label>
      <p class="small-footnote" data-sleeve-filename></p>
      <div class="addon-fields">${field('artWidth','กว้าง (mm)',.1,10000,.1,state.artWidth)}${field('artHeight','สูง (mm)',.1,10000,.1,state.artHeight)}
      ${field('offsetX','เลื่อนซ้าย / ขวา (mm)',-10000,10000,.1,state.offsetX)}${field('offsetY','เลื่อนขึ้น / ลง (mm)',-10000,10000,.1,state.offsetY)}</div>
      <div class="addon-actions"><button type="button" class="outline-btn small" data-sleeve-fit>พอดีกับแบบคลี่</button><button type="button" class="outline-btn small" data-sleeve-remove>ลบอาร์ตเวิร์ก</button></div>
      <div class="addon-rule"></div><h2>สีและกระดาษ</h2>
      <label>ระบบสี${select('mode',[['CMYK','CMYK'],['PMS','PMS (Pantone)']],state.mode)}</label>
      <div class="addon-fields addon-four" data-sleeve-cmyk>${['c','m','y','k'].map(k=>field(k,k.toUpperCase()+' %',0,100,1,state[k])).join('')}</div>
      <div class="addon-fields" data-sleeve-pms><label>รหัส PMS<input data-sleeve-field="pms" placeholder="เช่น 286 C, 123 C" maxlength="160" value="${e(state.pms)}"></label><label>สีบนจอ<input type="color" data-sleeve-field="spotPreview" value="${displayColor({...state,mode:'PMS'})}"></label></div>
      <div class="addon-fields"><label>ชนิดกระดาษ${select('stock',stocks.map(v=>[v,v]),state.stock)}</label><label>เนื้อกระดาษ${select('texture',textures.map(v=>[v,v]),state.texture)}</label>
      <label>โค้ดกระดาษ<input data-sleeve-field="stockCode" placeholder="ระบุโค้ดจากซัพพลายเออร์" maxlength="80" value="${e(state.stockCode)}"></label>${field('gsm','แกรมกระดาษ (g/m²)',30,1000,1,state.gsm)}</div>
      <p class="small-footnote">ค่าหมึกบันทึกในสเปก สีในภาพและ SVG เป็น RGB สำหรับเทียบแบบ</p>
    </section>
    <div class="addon-previews">
      <section class="panel addon-preview"><header><div><h2>ภาพปลอกสวม 3D</h2><p>ภาพจำลองทรงพับและตำแหน่งอาร์ตเวิร์ก</p></div></header><canvas data-sleeve-3d width="1600" height="1000" role="img" aria-label="ภาพจำลองปลอกสวมกล่อง 3D"></canvas></section>
      <section class="panel addon-preview"><header><div><h2>แบบคลี่</h2><p data-sleeve-net></p></div><div class="sleeve-legend"><span>เส้นตัด</span><span>เส้นพับ</span></div></header><img data-sleeve-dieline alt="แบบคลี่ปลอกสวมกล่อง"></section>
      <p class="addon-status" data-sleeve-status role="status"></p>
    </div>
  </div></main>`;
}

export function initSleeve(root){
  if(!root)return;
  const canvas=root.querySelector('[data-sleeve-3d]'),status=root.querySelector('[data-sleeve-status]');
  let saveReady=false, assetChange=0;
  function save(){
    try{localStorage.setItem(KEY,JSON.stringify(state));status.textContent='';}
    catch{status.textContent='บันทึกร่างในเบราว์เซอร์ไม่ได้ โปรดส่งออกแบบก่อนปิดหน้า';}
  }
  function update(){
    const g=sleeveGeometry(state),seq=++activeGeneration;
    const png=root.querySelector('[data-sleeve-export="png"]');
    png.disabled=true;saveReady=false;
    root.querySelector('[data-sleeve-glue]').hidden=!g.glue;
    root.querySelector('[data-sleeve-cmyk]').hidden=state.mode!=='CMYK';
    root.querySelector('[data-sleeve-pms]').hidden=state.mode!=='PMS';
    root.querySelector('[data-sleeve-filename]').textContent=state.art?.name||'';
    root.querySelector('[data-sleeve-net]').textContent=`${g.length} × ${g.netHeight} mm · ตัดตก ${g.bleed} mm`;
    root.querySelector('[data-sleeve-dieline]').src=svgImage(sleeveSvg(state,true));
    const target=document.createElement('canvas');
    target.width=canvas.width;target.height=canvas.height;
    void renderSleeve(target,state).then(()=>{
      if(seq!==activeGeneration||!root.isConnected)return;
      canvas.getContext('2d').drawImage(target,0,0);png.disabled=false;saveReady=true;
    }).catch(error=>{if(seq===activeGeneration&&root.isConnected)status.textContent=error.message;});
  }
  function fit(){
    const g=sleeveGeometry(state);
    state={...state,artWidth:g.canvasWidth,artHeight:round(g.netHeight-g.glue+g.bleed+(g.glue?0:g.bleed)),offsetX:0,offsetY:g.glue?-g.bleed/2:0};
    for(const key of ['artWidth','artHeight','offsetX','offsetY'])root.querySelector(`[data-sleeve-field="${key}"]`).value=state[key];
  }
  root.addEventListener('change',async ev=>{
    const t=ev.target,key=t.dataset.sleeveField;
    if(key){
      state={...state,[key]:t.type==='number'?clamp(t.value,+t.min,+t.max,state[key]):t.value};
      if(t.type==='number')t.value=state[key];
      save();update();return;
    }
    if(!t.matches('[data-sleeve-art]')||!t.files?.length)return;
    const file=t.files[0],seq=++assetChange;t.value='';
    try{
      if(file.size>2_500_000)throw Error('ไฟล์อาร์ตเวิร์กต้องไม่เกิน 2.5 MB');
      let art;
      if(/\.svg$/i.test(file.name)){
        // Packaging artwork may contain more than the three colours used on pen barrels.
        const {markup,viewBox}=parseSafeSvg(await file.text(),{maxColors:Infinity});
        art={name:file.name,markup,viewBox};
      }else{
        if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('รองรับ SVG, PNG, JPEG และ WebP');
        const data=await fileFromInput(file);await imageOf(data);art={name:file.name,data};
      }
      if(seq!==assetChange||!root.isConnected)return;
      state={...state,art};fit();save();update();
    }catch(error){if(seq===assetChange)status.textContent=error.message;}
  });
  root.addEventListener('click',ev=>{
    const btn=ev.target.closest('button');
    if(!btn)return;
    if(btn.matches('[data-sleeve-fit]')){fit();save();update();}
    if(btn.matches('[data-sleeve-remove]')){assetChange++;state={...state,art:null};save();update();}
    const format=btn.dataset.sleeveExport;
    if(format==='svg')downloadText(sleeveSvg(state),'SCCUSTOM-sleeve-1to1.svg');
    if(format==='spec')downloadText(JSON.stringify(printSpec(state),null,2),'SCCUSTOM-sleeve-spec.json','application/json');
    if(format==='png'&&saveReady)canvas.toBlob(blob=>{
      if(blob)downloadBlob(blob,'SCCUSTOM-sleeve-3D.png');else status.textContent='ส่งออกภาพ 3D ไม่สำเร็จ';
    },'image/png');
  });
  update();
}
