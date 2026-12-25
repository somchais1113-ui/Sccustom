import {GENERATED_PRODUCTS} from './generated-product-catalog.js';
import {layoutFor,artworkParts,artworkMode} from './print-layout.js';
// SCCUSTOM | Editable product master and default template branding.
// All six colourway examples below are visual DEMOS, not verified factory SKUs.
export const PRODUCT = {
  id:'QTM-341224', brand:'Quantum', model:'341224', type:'ปากกาลูกลื่น', nib:'0.5 mm',
  name:'Quantum 341224 / 0.5 mm', printProcess:'Silkscreen',
  lengthMm:140, printWidthMm:28.3, printHeightMm:4.5,
  variants:[
    {id:'sky',name:'ฟ้า',en:'Sky Blue',swatch:'#39C4E5',photo:'assets/pen-sky.webp',photoFrame:{width:970,height:151,left:18,right:952}},
    {id:'pink',name:'ชมพู',en:'Pink',swatch:'#F49DC1',photo:'assets/pen-pink.webp',photoFrame:{width:970,height:151,left:18,right:952}},
    {id:'yellow',name:'เหลือง',en:'Yellow',swatch:'#F7D534',photo:'assets/pen-yellow.webp',photoFrame:{width:970,height:151,left:18,right:952}},
    {id:'mint',name:'เขียวมิ้นท์',en:'Mint Green',swatch:'#78D1A2',photo:'assets/pen-mint.webp',photoFrame:{width:970,height:151,left:18,right:952}},
    {id:'purple',name:'ม่วง',en:'Purple',swatch:'#B49AE2',photo:'assets/pen-purple.webp',photoFrame:{width:970,height:151,left:18,right:952}},
    {id:'black',name:'ดำ',en:'Black',swatch:'#344050',photo:'assets/pen-black.webp',photoFrame:{width:970,height:151,left:16,right:952}}
  ]
};
export const STICKER_HANDLING_OPTIONS=Object.freeze([
  {value:'',label:'เลือกการจัดการฉลาก'},
  {value:'remove',label:'ลอกสติ๊กเกอร์'},
  {value:'keep',label:'ไม่ลอกสติ๊กเกอร์'}
]);
export function stickerHandling(job){return ['remove','keep'].includes(job?.stickerHandling)?job.stickerHandling:'';}
export function stickerHandlingLabel(job){const value=stickerHandling(job);return value?STICKER_HANDLING_OPTIONS.find(o=>o.value===value).label:'ยังไม่ระบุ';}
export const PRODUCTION_METHODS=Object.freeze(['Silkscreen','Engraving']);
export function productionMethod(job,product=PRODUCT){
  const value=job?.productionMethod??job?.productSpec?.printProcess??product.printProcess;
  return PRODUCTION_METHODS.includes(value)?value:'Silkscreen';
}
export const isEngraving=(job)=>productionMethod(job)==='Engraving';
export function setProductionMethod(job,value){
  if(!PRODUCTION_METHODS.includes(value)||productionMethod(job)===value)return false;
  job.productionMethod=value;
  job.ackNotes=false;
  job.approvalLayoutKey=null;
  job.printLocationId=job.printSide==='standard'?'barrel-standard':'barrel';
  job.designReview=undefined;
  activateJobProduct(job);
  return true;
}
export const INKS = [
  {id:'black',name:'PANTONE BLACK C',short:'BLACK C',hex:'#181b21'},
  {id:'white',name:'WHITE',short:'WHITE',hex:'#ffffff'},
  {id:'red',name:'PANTONE 186 C (ตัวอย่าง)',short:'RED',hex:'#ce2445'},
  {id:'blue',name:'PANTONE 300 C (ตัวอย่าง)',short:'BLUE',hex:'#0076ce'},
  {id:'orange',name:'PANTONE 165 C (ตัวอย่าง)',short:'ORANGE',hex:'#f36e32'},
  {id:'green',name:'PANTONE 347 C (ตัวอย่าง)',short:'GREEN',hex:'#009b62'},
  {id:'yellow',name:'YELLOW (ตัวอย่าง)',short:'YELLOW',hex:'#f2ce18'}
];
export const NOTICES = [
  'ภาพปากกาและสีด้ามบนจอเป็นภาพจำลองเพื่อการจัดวาง ไม่ใช่หลักฐานยืนยันเฉดสีหรือการผลิต',
  'ให้ยึดขนาดที่ระบุเป็นมิลลิเมตรและไฟล์ Artwork 1:1 เท่านั้น ห้ามใช้ Fit to Page',
  'การแสดงผลบนหน้าจอไม่ได้มีขนาด 1:1 และเฉดสีจริงต้องตรวจสอบกับโรงงาน',
  'ไฟล์เวกเตอร์ต้องไม่มีตัวอักษรที่ยังไม่แปลงเป็น Outlines และควรตรวจสอบรายละเอียดเล็กก่อนสั่งผลิต',
  'หากเปลี่ยนโลโก้ ขนาด สีสกรีน หรือตำแหน่งหลังอนุมัติ ต้องให้ลูกค้าอนุมัติ Revision ใหม่',
  'ข้อความที่พิมพ์เองต้องแปลงเป็น Vector Outlines และตรวจตำแหน่งสระ/วรรณยุกต์ภาษาไทยก่อนส่ง Supplier'
];
export function newJob(){
  const initial=withRememberedLength(productCatalog().find(p=>p.id===PRODUCT.id)||{...PRODUCT,printProcess:'Silkscreen'});
  return {
    id:'ART-'+new Date().getFullYear()+'-'+Math.floor(Date.now()%1000000).toString().padStart(6,'0'),
    createdAt:new Date().toISOString(), modifiedAt:new Date().toISOString(), revision:1,
    customer:'',representative:'',departmentCode:'',po:'',ext:'',stickerHandling:'',productId:PRODUCT.id,productSpec:structuredClone(initial),brandId:null,
    inkCount:1,sameInk:true,sharedInks:['black','red'],inkAssignments:{},
    variants:Object.fromEntries(initial.variants.map(v=>[v.id,{enabled:true,qty:200,inks:[v.id==='black'?'white':'black','red']} ])),
    logo:{sourceType:'demo',name:'MARDOZIA — SAMPLE',data:null,markup:null,palette:['#181b21'],aspect:6,vector:false,notes:[]},
    textArtwork:{text:'',family:'Prompt',weight:'700',status:'not-generated',fontFileName:''},fit:94,offsetX:0,offsetY:0,selectedVariant:initial.variants[0].id,ackNotes:false,customerApproved:false,approvedAt:null,
    status:'Draft'
  };
}
export const relFile = path => new URL(path,document.baseURI).href;
export function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const PANTONE_PREFIX='pantone:';
export function customPantoneId(code,hex=''){
  const c=String(code??'').trim().toUpperCase().replace(/^PANTONE\s+/, '').replace(/\s+/g,' ');
  if(!/^(?:[0-9]{2,4}|(?:WARM GRAY|COOL GRAY|BLACK|RED|BLUE|ORANGE|YELLOW|GREEN|VIOLET|PURPLE|MAGENTA|PINK|RUBINE RED|RHODAMINE RED|REFLEX BLUE|PROCESS BLUE|WARM RED)(?: [0-9]{1,2})?) [CU]$/.test(c))return null;
  if(hex&&!/^#[a-f0-9]{6}$/i.test(hex))return null;
  return PANTONE_PREFIX+c+(hex?':'+hex.toLowerCase():'');
}
export function ink(id){
  const preset=INKS.find(i=>i.id===id);
  if(preset)return {...preset,key:({black:'BLACK C',red:'186 C',blue:'300 C',orange:'165 C',green:'347 C'})[id]||id};
  if(typeof id==='string'&&id.startsWith(PANTONE_PREFIX)){
    const [code,color='']=id.slice(PANTONE_PREFIX.length).split(':');
    if(customPantoneId(code,color)===id)return {id,key:code,name:'PANTONE '+code,short:code,hex:color||'#64748b',custom:true,previewHex:color};
  }
  return {id,key:null,name:'ยังไม่ระบุสีหมึก',short:'ยังไม่ระบุ',hex:'#9ca3af'};
}
export function inkSelection(job,id){
  const slots=variantInks(job,id), keys=slots.map(v=>ink(v).key), distinct=new Set(keys.filter(Boolean));
  return {count:distinct.size,valid:Number.isInteger(job.inkCount)&&job.inkCount>=1&&job.inkCount<=2&&keys.length===job.inkCount&&distinct.size===keys.length};
}
export function activeVariants(job){return PRODUCT.variants.filter(v=>job.variants?.[v.id]?.enabled);}
export function variantInks(job,id){const list=job.sameInk?job.sharedInks:job.variants?.[id]?.inks;return Array.isArray(list)?list.slice(0,Math.max(0,Math.min(2,Number(job.inkCount)||0))):[];}
// Raster files can be tinted for customer proof, but are never verified color separations.
export const RASTER_LOGO_MODES=Object.freeze(['alpha','white','original']);
export function rasterLogoAsset(job){
  return artworkParts(job).find(p=>p.kind==='logo'&&!p.asset.vector&&p.asset.data)?.asset||null;
}
export function rasterLogoMode(job,asset=rasterLogoAsset(job)){
  if(!asset||isEngraving(job))return 'original';
  if(RASTER_LOGO_MODES.includes(job.rasterLogoMode))return job.rasterLogoMode;
  if(RASTER_LOGO_MODES.includes(asset.previewMask))return asset.previewMask;
  // Legacy uploads: AI is rendered with transparency; JPEG usually has a white matte.
  return /^data:image\/jpeg;/i.test(asset.data||'')?'white':'alpha';
}
export function inkSourceGroups(job){
  return artworkParts(job).flatMap(({kind,asset})=>kind==='text'
    ?[{key:'text',kind:'text',color:null,asset}]
    :asset.vector?(asset.palette||[]).map(color=>({key:'logo:'+color.toLowerCase(),kind:'logo',color,asset}))
    :asset.data&&rasterLogoMode(job,asset)!=='original'?[{key:'logo:raster',kind:'logo',color:null,raster:true,asset}]:[]);
}
export function sourceInkSlot(job,kind,color,asset){
  if(isEngraving(job))return 0;
  const raster=kind==='logo'&&!asset?.vector&&!!asset?.data;
  const key=kind==='text'?'text':raster?'logo:raster':'logo:'+String(color).toLowerCase();
  const assignments=job.inkAssignments||{};
  const slot=Object.hasOwn(assignments,key)?assignments[key]:(kind==='text'||raster)?0:(asset?.palette||[]).indexOf(color);
  return Number.isInteger(slot)&&slot>=0&&slot<Math.min(2,job.inkCount)?slot:null;
}
export function inkAssignmentStatus(job){
  const groups=inkSourceGroups(job).map(g=>({...g,slot:sourceInkSlot(job,g.kind,g.color,g.asset)}));
  return {groups,unassigned:groups.filter(g=>g.slot===null),used:new Set(groups.filter(g=>g.slot!==null).map(g=>g.slot)).size};
}
export function setInkCount(job,count){
  if(![1,2].includes(count))return false;
  job.inkCount=count;
  if(count===1)job.inkAssignments=Object.fromEntries(inkSourceGroups(job).map(g=>[g.key,0]));
  return true;
}
export function initializeLogoInks(job,logo){
  job.inkAssignments=Object.fromEntries(Object.entries(job.inkAssignments||{}).filter(([k])=>k==='text'));
  delete job.rasterLogoMode;
  if(!logo.vector&&logo.data)job.rasterLogoMode=rasterLogoMode(job,logo);
  if(logo.vector&&(logo.palette||[]).length>1)job.inkCount=2;
}
export function artworkNeedsContrast(job,id){
  if(isEngraving(job))return false;
  const pale=c=>/^#[a-f0-9]{6}$/i.test(c||'')&&[1,3,5].every(i=>parseInt(c.slice(i,i+2),16)>=220);
  const inks=variantInks(job,id).map(ink);
  return artworkParts(job).some(({kind,asset})=>kind==='logo'&&!asset.vector
    ?((rasterLogoMode(job,asset)!=='original'&&pale(inks[sourceInkSlot(job,kind,null,asset)]?.hex))||(asset.hasLightArtwork??asset.sourceType==='raster'))
    :kind==='text'?pale(inks[sourceInkSlot(job,kind,null,asset)]?.hex)
    :(asset.palette||[]).some(color=>pale(color)||pale(inks[sourceInkSlot(job,kind,color,asset)]?.hex||color)));
}
export function printInkSummary(job){
  if(isEngraving(job))return {kind:'none',count:0,label:'ไม่ใช้หมึก',detail:'Engraving'};
  const parts=artworkParts(job),selected=activeVariants(job);
  const counts=selected.map(v=>inkSelection(job,v.id));
  const known=parts.length===(artworkMode(job)==='both'?2:1)&&parts.every(p=>p.asset.vector&&!(p.kind==='logo'&&!(p.asset.palette||[]).length));
  const {unassigned,used}=inkAssignmentStatus(job);
  const valid=counts.length>0&&counts.every(x=>x.valid);
  const details=unassigned.length?'กำหนด Ink ให้ครบทุกสีต้นฉบับ ('+unassigned.length+' สี/ส่วนที่ยังไม่ได้กำหนด)':!counts.length?'ยังไม่ได้เลือกสีด้าม':!valid?'เลือกสีหมึกให้ครบและไม่ซ้ำกันในแต่ละสีด้าม (สูงสุด 2 สี)':!known?(rasterLogoAsset(job)?(rasterLogoMode(job)==='original'?'ภาพต้นฉบับ · ยังไม่ยืนยันชั้นหมึกผลิต':'ปรับสีสำหรับ Preview แล้ว · ยังไม่ยืนยันชั้นหมึกผลิต'):'รอตรวจจำนวนสีจากไฟล์เวกเตอร์'):used!==job.inkCount?'Artwork ใช้ '+used+' ชั้นหมึก แต่ตั้งไว้ '+job.inkCount+' สี':'ตรวจการกำหนดชั้นหมึกแล้ว';
  if(!valid||!known||unassigned.length||used!==job.inkCount)return {kind:'review',count:null,label:([1,2].includes(job.inkCount)?job.inkCount+' สีพิมพ์ (ตั้งไว้)':'กำหนดหมึกใหม่ (สูงสุด 2 สี)'),detail:details};
  return {kind:'matched',count:used,label:used+' สีพิมพ์',detail:details};
}
export function logoSize(job){const {width,height}=position(job);return {width,height};}
export function position(job){return layoutFor(job,PRODUCT);}
export function safeFilename(value){return String(value||'artwork').replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,75);}

// Catalog is local to the browser until synchronized through a trusted API.
export const CATALOG_BRANDS=[
  {id:'quantum',code:'QTM',name:'Quantum'}, {id:'elephant',code:'ELP',name:'Elephant'},
  {id:'elfen',code:'EFN',name:'Elfen'}, {id:'uni',code:'UNI',name:'Uni'},
  {id:'mitsubishi',code:'MIT',name:'Mitsubishi'}, {id:'master-art',code:'MTA',name:'Master Art'},
  {id:'ultimatum',code:'ULT',name:'Ultimatum'}, {id:'artifact',code:'ATF',name:'Artifact'},
  {id:'cross',code:'CROSS',name:'CROSS'}
];
const CATALOG_KEY='sccustom-product-masters-v2';
let catalogDemoScope=false;
export function setCatalogDemoScope(value){catalogDemoScope=value===true;}
const scopedCatalogKey=key=>catalogDemoScope?key+'-admin-demo':key;
const DEMO_PRODUCT=structuredClone(PRODUCT);
const smoothVariants=[
  {id:'sky',name:'ฟ้า',en:'Sky Blue',swatch:'#72C4DD',sku:'314224'},
  {id:'pink',name:'ชมพู',en:'Pink',swatch:'#EF98C9',sku:'314231'},
  {id:'green',name:'เขียว',en:'Green',swatch:'#39ABB1',sourceCode:'31422x'},
  {id:'red',name:'แดง',en:'Red',swatch:'#E92C35',sourceCode:'31422x'},
  {id:'peach',name:'พีช',en:'Peach',swatch:'#F8A66D',sku:'314217'},
  {id:'purple',name:'ม่วง',en:'Purple',swatch:'#9685B3',sku:'314248'},
];
const smoothProduct={
  id:'QTM-314231',brand:'Quantum',model:'314231',type:'ปากกาเจล',nib:'0.5 mm',
  series:'SMOOTH 05',name:'Quantum SMOOTH 05 / 0.5 mm',printProcess:'Silkscreen',
  // Mockup uses the existing template until the physical length and print area are supplied.
  lengthMm:DEMO_PRODUCT.lengthMm,printWidthMm:DEMO_PRODUCT.printWidthMm,printHeightMm:DEMO_PRODUCT.printHeightMm,
  previewOnly:true,verified:false,
  variants:smoothVariants.map(variant=>({
    ...variant,photo:'assets/products/quantum/QTM-314231/qtm_314231_'+variant.id+'_side_web_v002.webp',photoFrame:{width:1300,height:202,left:0,right:1300},
  })),
};
export function savedProductMasters(){
  try{
    const saved=JSON.parse(localStorage.getItem(scopedCatalogKey(CATALOG_KEY))||'[]');
    return Array.isArray(saved)?saved:[];
  }catch{return [];}
}
// Names are presentation labels, not IDs; existing jobs and SKU links stay intact.
export function productDisplayName(product){
  const code=CATALOG_BRANDS.find(b=>b.name===product?.brand)?.code||'';
  let model=String(product?.series||product?.model||'').trim().replace(/\s+/g,' ').toUpperCase();
  if(code&&model.startsWith(code+'-'))model=model.slice(code.length+1).trim();
  return code&&model?code+'-'+model:model||code;
}
// Upgrade only the exact previously bundled SMOOTH asset references, never local
// replacement photos or a saved job's print dimensions, colour selection or artwork.
export function refreshProductPhotos(product){
  if(!product?.variants)return product;
  const current=GENERATED_PRODUCTS.find(p=>p.id===product.id)||(product.id==='QTM-314231'?smoothProduct:product.id==='QTM-341224'?DEMO_PRODUCT:null);
  const variants=product.variants.map(v=>{
    const match=current?.variants.find(item=>item.id===v.id);
    if(!match)return v;
    const old=product.id==='QTM-314231'?'assets/products/quantum/QTM-314231/qtm_314231_'+v.id+'_side_web_v001.webp':null;
    const sameAsset=v.photo===old||v.photo?.split('?')[0]===match.photo?.split('?')[0];
    if(!sameAsset)return v;
    return {...v,photo:match.photo,photoFrame:match.photoFrame||v.photoFrame,...(!v.sourceCode&&match.sourceCode?{sourceCode:match.sourceCode}:{})};
  });
  return {...product,variants};
}
export function productCatalog(){
  const byId=new Map([DEMO_PRODUCT,smoothProduct,...GENERATED_PRODUCTS].map(product=>[product.id,product]));
  for(const product of savedProductMasters()){
    if(product?.id)byId.set(product.id,refreshProductPhotos(product));
  }
  return [...byId.values()];
}
export function saveProductMaster(p){
  if(!p?.id||!p?.brand||!p?.model||!Array.isArray(p.variants)||!p.variants.length)throw Error('ข้อมูลสินค้าไม่ครบ');
  const list=savedProductMasters(),i=list.findIndex(x=>x?.id===p.id);
  if(i>=0)list[i]=p;else list.push(p);
  localStorage.setItem(scopedCatalogKey(CATALOG_KEY),JSON.stringify(list));
}
export function useProduct(p){
  if(!p||!p.printWidthMm||!p.printHeightMm||!p.variants?.length)throw Error('Product Master ไม่ถูกต้อง');
  for(const key of Object.keys(PRODUCT))delete PRODUCT[key];
  Object.assign(PRODUCT,structuredClone(p));
}
export function activateJobProduct(j){
  // Preserve legacy approved raster proofs; unapproved ones use the new live recoloring.
  if(j.customerApproved&&!RASTER_LOGO_MODES.includes(j.rasterLogoMode)&&rasterLogoAsset(j))j.rasterLogoMode='original';
  if(![1,2].includes(j.inkCount)){j.inkCount=Number(j.inkCount)>=2?2:1;j.ackNotes=false;j.approvalLayoutKey=null;j.customerApproved=false;}

  const p=refreshProductPhotos(j.productSpec||productCatalog().find(p=>p.id===j.productId)||DEMO_PRODUCT);
  if(j.productSpec)j.productSpec=p;
  useProduct({...p,printProcess:productionMethod(j,p)});
}
export function applyProductToJob(j,p){
  if(j.productId!==p.id){delete j.printAreaOverride;delete j.penPlacement;delete j.autoPrintArea;j.stickerHandling='';j.printSide='opposite';j.sidePhotos=null;}
  j.productId=p.id;j.productSpec=structuredClone(withRememberedLength(p));activateJobProduct(j);
  j.variants=Object.fromEntries(p.variants.map(v=>[v.id,{enabled:true,qty:0,inks:['black','red','blue']} ]));
  j.selectedVariant=p.variants[0].id;j.customerApproved=false;j.approvedAt=null;j.ackNotes=false;
  j.status='Draft';j.revision++;delete j.penPlacement;delete j.autoPrintArea;j.fit=94;j.offsetX=0;j.offsetY=0;j.printLocationId=j.printSide==='standard'?'barrel-standard':'barrel';j.gapMm=undefined;
}
export function proposedFilename(brandCode,model,variant,kind='side',type='web',version='v001',ext='webp'){
  const scrub=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  return [scrub(brandCode),scrub(model),scrub(variant),scrub(kind),scrub(type),scrub(version)].join('_')+'.'+scrub(ext);
}


export function variantDisplayName(v){
  return (v?.sku||v?.sourceCode||'รอยืนยันรหัส')+'_'+(v?.name||'');
}
const LENGTH_KEY='sccustom-product-lengths-v1';
function storedLengths(){
  try { const data=JSON.parse(localStorage.getItem(scopedCatalogKey(LENGTH_KEY))||'{}');return data&&typeof data==='object'&&!Array.isArray(data)?data:{}; }
  catch {return {};}
}
export function validProductLength(value){
  return Number.isFinite(Number(value))&&Number(value)>=1&&Number(value)<=500;
}
export function rememberedProductLength(id){
  const value=storedLengths()[id];return validProductLength(value)?Number(value):null;
}
function manualLength(product,value){
  const changed=Number(product.lengthMm)!==value;
  return {...product,lengthMm:value,lengthSource:'manual',
    ...(changed?{previewOnly:true,verified:false}:{})};
}
function withRememberedLength(product){
  const value=rememberedProductLength(product.id);
  return value===null?product:manualLength(product,value);
}
export function setJobProductLength(j,value){
  if(!validProductLength(value))return false;
  const length=Math.round(Number(value)*10)/10;
  const original=j.productSpec||PRODUCT;
  j.productSpec=manualLength(original,length);
  try {const lengths=storedLengths();lengths[j.productId]=length;localStorage.setItem(scopedCatalogKey(LENGTH_KEY),JSON.stringify(lengths));}catch{}
  activateJobProduct(j);return true;
}

