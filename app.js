import {stickerPhoto,stickerPhotoSummary,stickerPhotoMessage,prepareStickerPhotos,printSide} from './sticker-photo.js?v=20261211-flip01';
import {submitTrackerDraft, trackerEndpoint, trackerRecord} from './team-tracker.js';
import {TEAM_TRACKER_ENDPOINT} from './config/team-tracker.js';
import {studioStatus} from './studio-status.js';
import {currentLanguage,changeLanguage,languageDialog,applyUiLanguage} from './i18n.js?v=20261214-production01';
import {PROFILE_GOOGLE_CLIENT_ID} from './config/profile-config.js';
import {googleProfile,signInProfile,signOutProfile,restoreHubCredential,clearHubCredential} from './profile-auth.js?v=20261211-session01';
import {CSS_PX_PER_MM,CALIBRATION_MM,calibratePxPerMm,mmToPx,validLength,rulerTicks,displaySignature} from './scale-tools.js';
import {artworkMode,fontLineSize,layoutFingerprint,printableRows,printableText,profilesFor,roundMm,sizeTextRows,textLineCount,textRows} from './print-layout.js';
import {frameSummary, compositionControls, designReviewControls} from './compose-ui.js';
import { BRANDS, brandLogos, BRAND_LOGO_REQUIRED } from './brand-logos.js';
import {PRODUCT,INKS,NOTICES,newJob,activeVariants,variantInks,ink,position,logoSize,escapeHtml,relFile,CATALOG_BRANDS,productCatalog,saveProductMaster,applyProductToJob,activateJobProduct,proposedFilename,productionMethod,isEngraving,setProductionMethod,PRODUCTION_METHODS,STICKER_HANDLING_OPTIONS,stickerHandling,stickerHandlingLabel,customPantoneId,printInkSummary} from './data.js';
import {ARTWORK_FONTS,convertTextToOutlines,outlineCatalogText} from './text-outline.js?v=20261214-production01';
import {getClientId,setClientId,driveConnected,connectDrive,disconnectDrive,saveJobToDrive,listDriveJobs,fetchDriveJob} from './drive-sync.js';
import {artworkSvg,svgDataUri,processLogo,parseSafeSvg} from './vector.js';
import {createDraftFile,downloadDraftProof,renderDraft} from './draft-proof.js?v=20261214-production01';
import {artworkSheetPlan} from './artwork-sheet.js?v=20261211-flip01';
import {readExportAuditHistory,createExportAudit,recordExportAudit} from './export-audit.js';
import {preflight,canExportProduction,createProductionSvgFile,downloadBlob,downloadText,exportSvg,exportProductionZip,openPdfPrint,exportDesignReview} from './exporter.js?v=20261214-production01';
import {artworkEmailMessage,authorizeArtworkEmail,isArtworkEmail,sendArtworkEmail} from './artwork-email.js?v=20261214-production01';
import {bindConverter,converterPage} from './converter-ui.js';

const STORE='sccustom-artwork-studio-v1';
const THEME_KEY='sccustom-ui-theme-v1';
let visualTheme='light';
try{visualTheme=localStorage.getItem(THEME_KEY)==='dark'?'dark':'light';}catch(_error){/* Private browsing can block storage; keep a safe light default. */}
function applyVisualTheme(){
  if(typeof document!=='undefined'&&document.documentElement){
    document.documentElement.dataset.theme=visualTheme;
    document.documentElement.style.colorScheme=visualTheme;
  }
}
function toggleVisualTheme(){
  visualTheme=visualTheme==='dark'?'light':'dark';
  try{localStorage.setItem(THEME_KEY,visualTheme);}catch(_error){/* Theme still works until reload. */}
  applyVisualTheme();
}

const app=document.querySelector('#app');
// Internal stage IDs stay stable for editor shortcuts.
const WORKFLOW_STAGES=[1,3,2,4];
const WORKFLOW_NAMES=['เลือกสินค้า และใส่ข้อมูล','จัดวางอาร์ตเวิร์ค','เลือกสีด้ามปากกา','ตรวจแบบ / ส่งออก'];
let jobs=[],jobIndex=0,view='editor',step=1,previewMode='all',zoom=100,toastTimer=0;
let logoUploadPending=false,logoDragDepth=0;
let studioMode='product',localSaveState='idle',languageDialogOpen=false,artworkPreviewOpen=false;
const studioPanels=new Set();
let screenRate=CSS_PX_PER_MM,screenScaleKey=displaySignature(typeof window==='undefined'?null:window),scaleConfirmed=false,scaleAdjusted=false;
function resetScale(){screenRate=CSS_PX_PER_MM;scaleConfirmed=false;scaleAdjusted=false;screenScaleKey=displaySignature(window);}
function checkScale(){if(screenScaleKey!==displaySignature(window)){resetScale();return true;}return false;}
// UI-only export feedback; never affects production approval.
const draftExportStates=new WeakMap();
let draftExportBusy=false;
const mailDrafts=new WeakMap();
const outlineStates=new WeakMap();
const uploadedFonts=new WeakMap();
const completedSteps=new WeakMap();
function persist(){
  try{localStorage.setItem(STORE,JSON.stringify({jobs,jobIndex}));localSaveState='saved';return true;}
  catch(err){localSaveState='failed';notify('พื้นที่เก็บข้อมูลเบราว์เซอร์เต็ม กรุณา Export Project JSON สำรอง',true);return false;}
}
try{
  const stored=JSON.parse(localStorage.getItem(STORE)||'null');
  if(stored?.jobs?.length&&Array.isArray(stored.jobs)){jobs=stored.jobs;jobIndex=Math.min(Math.max(0,stored.jobIndex||0),jobs.length-1);}
}catch(e){console.warn('Saved state could not be opened',e);}
if(!jobs.length){jobs=[newJob()];jobIndex=0;persist();}else{localSaveState='saved';}
activateJobProduct(jobs[jobIndex]);
const job=()=>jobs[jobIndex];
let cloudJobs=[],pendingBrand='',lastFontFile=null;
function e(s){return escapeHtml(s);}
function select(options,selected,attrs=''){
  return `<select ${attrs}>${options.map(o=>`<option value="${e(o.value)}" ${String(selected)===String(o.value)?'selected':''}>${e(o.label)}</option>`).join('')}</select>`;
}
const inkOptions=()=>INKS.map(i=>({value:i.id,label:i.name}));
const CUSTOM_INK='custom-pantone';
const PANTONE_FINDER='https://www.pantone.com/na/en-us/color-finder';
function inkSlot(j,i,variant=''){
  const id=(variant?j.variants[variant]?.inks:j.sharedInks)?.[i];
  const current=ink(id);
  const opts=[...inkOptions(),...(current.custom?[{value:id,label:current.name}]:[]),{value:CUSTOM_INK,label:'ระบุรหัส Pantone เอง'}];
  if(!current.key&&id!==CUSTOM_INK)opts.unshift({value:'',label:'เลือกสีหมึก'});
  return `<div class="ink-slot"><label>Ink ${i+1} ${select(opts,current.key||id===CUSTOM_INK?id:'',variant?`data-variant-ink="${e(variant)}" data-ink-index="${i}"`:`data-shared-ink="${i}"`)}</label>
    ${id===CUSTOM_INK||current.custom?`<div class="custom-ink"><label>รหัส Pantone <input data-pantone-code maxlength="32" placeholder="เช่น 186 C" value="${e(current.custom?current.key:'')}"></label>
    <label>สีตัวอย่างบนจอ (HEX, ไม่บังคับ) <input data-pantone-hex maxlength="7" placeholder="#..." value="${e(current.previewHex||'')}"></label>
    <div class="custom-ink-actions"><button type="button" class="outline-btn" data-action="save-pantone" data-index="${i}" data-variant="${e(variant)}">ใช้รหัสนี้</button><a class="pantone-finder" href="${PANTONE_FINDER}" target="_blank" rel="noopener noreferrer">เทียบสีใน Pantone Color Finder ↗</a></div>
    <small>${current.custom&&!current.previewHex?'สีเทา = ยังไม่ได้ระบุสีตัวอย่างบนจอ · ':''}สีบนจอใช้เทียบคร่าว ๆ เท่านั้น ให้โรงงานยืนยันจากไกด์ Pantone และชิ้นงานจริง</small></div>`:''}</div>`;
}
function pill(text,kind='neutral'){return `<span class="pill pill-${kind}">${e(text)}</span>`;}
function icon(name,size=18){const paths={
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  convert:'<path d="M3 7h16m-4-4 4 4-4 4M21 17H5m4-4-4 4 4 4"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  moon:'<path d="M20.8 15.3A8.5 8.5 0 0 1 8.7 3.2 8.5 8.5 0 1 0 20.8 15.3Z"/>',
  sun:'<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  pen:'<path d="m12 19-7 2 2-7L17.5 3.5a2 2 0 0 1 3 3L10 17"/><path d="m15 6 3 3"/>',
  bag:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a4 4 0 0 1 8 0v2"/>',
  chart:'<path d="M4 20V11m6 9V6m6 14v-8m5 8H2"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4"/><path d="M12 17h.01"/>',
  save:'<path d="M4 4h14l2 2v14H4Z"/><path d="M8 4v6h8V4M8 20v-7h8v7"/>',
  sticker:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M15 21v-5a1 1 0 0 1 1-1h5M8 8h8m-8 4h6"/>',
  upload:'<path d="M12 16V3m-4 4 4-4 4 4M4 16v4h16v-4"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  alert:'<path d="m12 3 10 18H2L12 3Z"/><path d="M12 9v5m0 3v.1"/>',
  info:'<circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-10v.1"/>',
  arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
  back:'<path d="m12 19-7-7 7-7m-7 7h14"/>',
  download:'<path d="M12 3v12m-4-4 4 4 4-4M4 18v3h16v-3"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  trash:'<path d="M3 6h18M9 6V4h6v2M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  ruler:'<path d="M4 4h16v16H4zM8 4v5m4-5v3m4-3v5"/>',
  layers:'<path d="m12 2 9 5-9 5-9-5 9-5Zm-9 10 9 5 9-5m-18 5 9 5 9-5"/>',
  rotate:'<path d="M3 12a9 9 0 1 0 9-9H7m0 0 3-3M7 3l3 3"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  open:'<path d="M14 3h7v7m0-7-9 9"/><path d="M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6"/>',
  file:'<path d="M5 2h9l5 5v15H5Z"/><path d="M14 2v6h5M8 13h8m-8 4h8"/>',
  logo:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/>',
  eye:'<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="3"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  shield:'<path d="M12 2 3 6v6c0 5 4 8 9 10 5-2 9-5 9-10V6Z"/><path d="m9 12 2 2 4-4"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m4 18 5-5 4 4 3-3 4 4"/>'
};return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||paths.info}</svg>`;}
function notify(message,bad=false){
  let t=document.querySelector('#toast');if(!t)return alert(message);
  t.innerHTML=`${icon(bad?'alert':'check',17)} <span>${e(message)}</span>`;
  t.className='toast show '+(bad?'danger':'good');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),4300);
}
function invalidate(){const j=job();if(j.customerApproved){j.customerApproved=false;j.approvedAt=null;j.ackNotes=false;j.approvalLayoutKey=null;j.revision++;j.status='Draft';notify('Artwork เปลี่ยนแปลง: ยกเลิกการอนุมัติและเพิ่ม Revision แล้ว');}}
function changed(critical=true){if(critical)invalidate();job().modifiedAt=new Date().toISOString();persist();}
function currentInkNames(v){if(isEngraving(job()))return 'Engraving';return variantInks(job(),v.id).map(id=>ink(id).short).join(' + ');}
let verifiedHubRole='',roleCheckEpoch=0;
async function verifyHubRole(){
  const token=restoreHubCredential(), current=++roleCheckEpoch;
  verifiedHubRole='';if(!token)return;
  let client;try{
    const [{HUB_CONFIG},{createHubClient}]=await Promise.all([import('./config/hub-config.js?v=20261211-session01'),import('./hub-client.js?v=20261211-isolated01')]);
    client=createHubClient({bridgeUrl:HUB_CONFIG.bridgeUrl});
    const actor=await client.request('auth.me',token);
    if(current===roleCheckEpoch&&actor?.email===googleProfile()?.email){verifiedHubRole=actor.role;if(view==='profile')render();}
  }catch{if(current===roleCheckEpoch&&view==='profile')render();}finally{client?.close();}
}
function profileNav(){
  const account=googleProfile(), label=account?.name||'โปรไฟล์ / เข้าสู่ระบบ';
  return `<button type="button" class="rail-profile" data-action="go-view" data-view="profile" aria-label="${e(label)}" title="${e(label)}"${view==='profile'?' aria-current="page"':''}>
    <span class="profile-avatar" aria-hidden="true">${account?e(Array.from(account.name)[0]?.toUpperCase()||'G'):icon('user',20)}</span>
    <span class="profile-nav-text"><b>${e(label)}</b><small>${account?(verifiedHubRole||'บัญชี Google'):'ใช้งานแบบ Guest'}</small></span>
  </button>`;
}
function accountPage(){
  const account=googleProfile(), configured=PROFILE_GOOGLE_CLIENT_ID||getClientId();
  return `<main class="content-page profile-page"><div class="page-hero"><div><div class="eyebrow">SCCUSTOM / ACCOUNT</div><h1>โปรไฟล์</h1><p>เลือกเข้าสู่ระบบด้วย Google หรือกลับไปจัดแบบโดยไม่ต้องล็อกอิน</p></div><button type="button" class="outline-btn" data-action="go-view" data-view="editor">กลับไปจัดแบบ</button></div>
  <section class="panel profile-card" aria-labelledby="profile-account-title"><h2 id="profile-account-title">บัญชี Google</h2>
  ${account?`<p class="profile-account"><strong>${e(account.name)}</strong><span>${e(account.email)}</span></p><button type="button" class="outline-btn" data-action="profile-sign-out">ออกจากโปรไฟล์</button>`
  :`<p>ตอนนี้ใช้งานแบบ Guest</p><button type="button" class="primary-btn" data-action="profile-sign-in" ${configured?'':'disabled'}>เข้าสู่ระบบด้วย Google</button>
  ${configured?'':`<details open><summary>ตั้งค่า Google OAuth Client ID</summary><p>ต้องใช้ Web Client ID ที่อนุญาตให้ใช้กับโดเมน SCCUSTOM</p><label>Google OAuth Client ID <input id="profile-client-id" type="text" autocomplete="off" spellcheck="false" placeholder="…apps.googleusercontent.com"></label><button type="button" class="outline-btn" data-action="profile-save-client">บันทึก Client ID</button></details>`}`}
  <div class="profile-hub"><h3>สิทธิ์การใช้งาน</h3><p>${verifiedHubRole?e(verifiedHubRole)+' · ยืนยันจาก Central Hub':'ตรวจสอบบทบาทและจัดการสมาชิกจากทะเบียน Central Hub'}</p><button type="button" class="primary-btn" data-action="admin-portal">${icon('shield',18)} เปิด Admin / จัดการสิทธิ์</button></div><p class="profile-note">จำบัญชีบนเบราว์เซอร์นี้ · สิทธิ์จริงตรวจสอบผ่าน Central Hub</p></section></main>`;
}
function header(){
  const links=[['editor','pen','สร้าง Artwork'],['dashboard','file','งานของฉัน'],['library','bag','คลังสินค้า'],['converter','convert','แปลงไฟล์'],['reports','chart','รายงาน']];
  return `<header class="topbar" aria-label="SCCUSTOM navigation">
    <div class="rail-brand"><a class="app-logo sc-custom-logo" href="#" data-action="go-view" data-view="editor" title="SC CUSTOM · Smart Artwork Studio"><img src="./assets/sc-custom-lockup-512.webp" alt="SC CUSTOM · Smart Artwork Studio · Version 2026" width="502" height="512" decoding="async"></a></div>
    <div class="rail-section-label">WORKSPACE</div>
    <nav class="topnav" aria-label="Primary">${links.map(([id,ico,label])=>`<button data-action="go-view" data-view="${id}" class="${view===id?'nav-active':''}"${view===id?' aria-current="page"':''} title="${label}">${icon(ico,19)}<span>${label}</span></button>`).join('')}</nav>
    <div class="rail-spacer"></div>
    <div class="rail-meta"><span class="rail-meta-dot"></span><div><b>CREATIVE WORKSPACE</b><small>Artwork & production</small></div></div>
    <div class="rail-footer" aria-label="Workspace preferences">
      <div class="rail-footer-heading">PREFERENCES</div>
      <button type="button" class="rail-utility rail-theme" data-action="toggle-theme" aria-label="Switch to ${visualTheme==='dark'?'light':'dark'} mode" aria-pressed="${visualTheme==='dark'}">
        ${icon(visualTheme==='dark'?'moon':'sun',19)} <span>${visualTheme==='dark'?'Dark mode':'Light mode'}</span>
        <span class="theme-track" aria-hidden="true"><span class="theme-knob"></span></span>
      </button>
      <button type="button" class="language-trigger rail-utility" data-action="language-open" aria-haspopup="dialog" aria-expanded="${languageDialogOpen}" aria-label="Select website language">${icon('globe',19)}<span>ภาษา · ${currentLanguage().toUpperCase()}</span></button>
      <button class="rail-utility rail-help" type="button" data-action="go-view" data-view="help">${icon('help',19)} <span>คู่มือการใช้งาน</span></button>
      <button type="button" class="rail-utility rail-admin" data-action="admin-portal" title="Admin · จัดการสมาชิกและสิทธิ์">${icon('shield',19)}<span>Admin</span>${icon('open',14)}</button>
      ${profileNav()}
    </div>
  </header>`;
}
function brandLogoSmall(logo){return logo?`<img alt="" src="${e(logo.url)}">`:'<span class="brand-placeholder">ยังไม่ได้เลือกโลโก้</span>';}
function brandSelector(j,{showVisual=true}={}){
  const logo=brandLogos.get(j.brandId);
  const hasOptions=BRANDS.some(brand=>brandLogos.get(brand.id));
  const options=BRANDS.map(brand=>{
    const ready=brandLogos.get(brand.id);
    const suffix=ready?'':brandLogos.status(brand.id)==='unavailable'?' — เปิดไฟล์โลโก้ไม่ได้':' — ยังไม่ตั้งค่าโลโก้';
    return `<option value="${e(brand.id)}"${ready?(brand.id===j.brandId?' selected':''):' disabled'}>${e(brand.name+suffix)}</option>`;
  }).join('');
  return `<section class="brand-settings" aria-labelledby="template-brand-label">
    <h3 class="sidebar-subtitle"><label id="template-brand-label" for="template-brand">แบรนด์บนหัวเอกสาร</label></h3>
    ${showVisual?`<div class="brand-current${logo?' has-logo':''}">
      ${logo?`<img src="${e(logo.url)}" alt=""><strong>${e(logo.name)}</strong>`:'<span>ยังไม่ได้เลือกแบรนด์</span>'}
    </div>`:''}
    <select id="template-brand" class="brand-select" data-brand="1" aria-describedby="template-brand-help">
      <option value="" disabled${logo?'':' selected'}>เลือกแบรนด์</option>${options}
    </select>
    <p class="sidebar-tip" id="template-brand-help">${hasOptions?'เปลี่ยนเฉพาะโลโก้หัวเอกสาร ไม่เปลี่ยนแบบพิมพ์หรือสินค้า':'ยังไม่มีโลโก้พร้อมใช้ กรุณาติดต่อผู้ดูแล'}</p>
  </section>`;
}
function documentGate(j){return brandLogos.get(j.brandId)?'':'disabled';}
function documentBrandHint(j){
  if(!j.brandId||brandLogos.get(j.brandId))return '';
  const prior=BRANDS.find(b=>b.id===j.brandId);
  const message=j.brandId==='custom'?'งานเดิมใช้โลโก้หัวเอกสารที่อัปโหลดเอง กรุณาเลือกโลโก้กลางใหม่':prior?`โลโก้ ${prior.name} ของงานนี้ยังไม่พร้อมใช้ กรุณาเลือกโลโก้ที่ตั้งค่าแล้ว`:BRAND_LOGO_REQUIRED;
  return `<p class="brand-doc-hint">${e(message)}</p>`;
}
function sidebar(){const j=job(),steps=[['เลือกสินค้า',PRODUCT.brand+' / '+PRODUCT.model],['ตั้งค่าสีและรูปแบบ','สีด้าม / สีสกรีน'],['อัปโหลดและจัดวางโลโก้','ขนาดและตำแหน่งงานพิมพ์'],['ตรวจสอบและส่งออก','Proof / ไฟล์ผลิต']];return `<aside class="sidebar"><div class="side-head"><h3 id="workflow-heading">ขั้นตอนการสร้าง Artwork</h3><p>Guided production workflow</p></div><nav class="step-list" aria-labelledby="workflow-heading">${steps.map(([t,sub],i)=>`<button class="step ${step===i+1?'active':''}" data-action="goto-step" data-step="${i+1}"${step===i+1?' aria-current="step"':''}><span aria-hidden="true" class="step-number ${i+1<step?'done':''}">${i+1<step?icon('check',15):i+1}</span><span class="step-titles"><strong>${e(t)}</strong><small>${e(sub)}</small></span></button>`).join('')}</nav>${brandSelector(j)}<div class="tip-card"><div class="tip-card-title">${icon('info',18)} ข้อควรระวัง</div><p>${NOTICES[0]}</p><p>${NOTICES[1]}</p><p>งานพิมพ์รองรับสูงสุด 3 สี</p><button class="text-link" data-action="go-view" data-view="help">ดูข้อกำหนดทั้งหมด ${icon('arrow',14)}</button></div></aside>`;}
function workflowRibbon(){
  const j=job(),logo=brandLogos.get(j.brandId);
  const stageLabels=currentLanguage()==='th'?['ก่อนหน้า','กำลังทำ','ถัดไป']:['Previous','Current','Next'];
  const currentIndex=WORKFLOW_STAGES.indexOf(step);
  const completed=completedSteps.get(j);
  const doneLabel=currentLanguage()==='th'?'เสร็จแล้ว':'Done';
  return `<section class="workflow-ribbon" aria-label="Artwork workflow">
    <div class="workflow-topline">
    <div class="workflow-brand-first ${logo?'brand-ready':'brand-needs-selection'}">
      <div class="brand-first-head"><span class="brand-first-index">00</span><span><strong>แบรนด์หัวเอกสาร</strong><small>${logo?'พร้อมใช้กับเอกสารทางการ':'เลือกก่อนออก Customer Proof / Spec'}</small></span></div>
      ${logo?`<div class="brand-first-selected"><img src="${e(logo.url)}" alt=""><span>${e(logo.name)}</span></div>`:''}
      ${brandSelector(j,{showVisual:false})}
    </div>
      <div class="ribbon-context" role="group" aria-label="Job actions">
        <span class="ribbon-job">${icon('file',16)} <b>${e(j.id)}</b></span>
        <span class="ribbon-status">${pill(j.status,j.customerApproved?'success':'warning')}</span>
        <span class="ribbon-save-state" data-studio-save>${studioSaveLabel()}</span>
        <button type="button" class="outline-btn ribbon-save" data-action="save" aria-label="บันทึกร่าง">${icon('save',17)} <span>บันทึกร่าง</span></button>
        <button type="button" class="ribbon-preview" data-action="open-preview" aria-haspopup="dialog" aria-label="เปิด Preview เอกสาร Artwork">${icon('eye',19)} <span>Preview</span></button>
      </div>
    </div>
    <nav class="workflow-tabs" aria-label="Artwork steps">
    ${WORKFLOW_NAMES.map((name,i)=>{
      const id=WORKFLOW_STAGES[i],done=currentIndex>i&&completed?.has(id);
      return `<button type="button" class="workflow-tab ${currentIndex===i?'is-current':''} ${currentIndex>i?'is-completed':''}${i===currentIndex+1?' is-next':''}" data-action="goto-step" data-step="${id}" ${currentIndex===i?'aria-current="step"':''}>
       <span class="workflow-index">${done?icon('check',17):String(i+1).padStart(2,'0')}</span>
       <span class="workflow-tab-label"><strong>${name}</strong>${i<=currentIndex+1?`<small>${done?doneLabel:stageLabels[i<currentIndex?0:i===currentIndex?1:2]}</small>`:''}</span>
      </button>`;
    }).join('')}
    </nav>
    <h1 class="visually-hidden" id="studio-heading" tabindex="-1">${step===3?'จัดแบบพิมพ์':'ขั้นตอนการสร้าง Artwork'}</h1>
  </section>`;
}
function jobTop(){const j=job();return `<div class="workspace-heading"><div><div class="eyebrow">SCCUSTOM / ARTWORK WORKSPACE</div><h1>${step===1?'เลือกสินค้าและข้อมูลงาน':step===2?'ตั้งค่าสีและรูปแบบสินค้า':step===3?'อัปโหลดและจัดวางโลโก้':'ตรวจสอบ Artwork และส่งออก'}</h1><p>${step===1?'กำหนดข้อมูลลูกค้าและสินค้าเพื่อเริ่มสร้างแบบ':step===2?'กำหนดสีด้าม จำนวน และสีสกรีนสำหรับงานนี้':step===3?'จัดวางโลโก้ให้อยู่ภายในพื้นที่พิมพ์จริง': 'ตรวจแบบและสร้างเอกสารจาก Template เดียวกัน'}</p></div><div class="heading-actions"><span class="job-code">Job: ${e(j.id)}</span>${pill(j.status,j.customerApproved?'success':'warning')}<button class="outline-btn" data-action="save">${icon('save',16)} บันทึกร่าง</button></div></div>`;}
function jobPhoto(v,j=job()){return e(relFile(stickerPhoto(j,PRODUCT,v)));}
function stickerStatus(j=job()){
  const state=stickerPhotoSummary(j,PRODUCT,PRODUCT.variants);
  return `<p class="small-footnote sticker-preview-status" data-sticker-status data-state="${state}" role="status"${state==='original'?' hidden':''}>${e(stickerPhotoMessage(state))}</p>`;
}
function refreshStickerPhotos(j){
  // Update only photos/status after async decoding; never rerender and steal input focus.
  if(job()!==j||j.stickerHandling!=='remove')return;
  document.querySelectorAll('[data-sticker-photo]').forEach(el=>{
    const v=PRODUCT.variants.find(v=>v.id===el.dataset.stickerPhoto);
    if(v){const src=relFile(stickerPhoto(j,PRODUCT,v));if(el.src!==src)el.src=src;}
  });
  const state=stickerPhotoSummary(j,PRODUCT,PRODUCT.variants);
  document.querySelectorAll('[data-sticker-status]').forEach(el=>{
    el.dataset.state=state;el.hidden=state==='original';el.textContent=stickerPhotoMessage(state);
  });
}
function productStrip(){const j=job(),sample=activeVariants(j).find(v=>v.id===j.selectedVariant)||activeVariants(j)[0]||PRODUCT.variants[0];return `<div class="product-strip"><img class="${printSide(j)==='standard'?'pen-photo-flipped':''}" data-sticker-photo="${e(sample?.id||'')}" src="${sample?jobPhoto(sample):relFile('assets/pen-sky.webp')}" alt="Product preview"><div class="prod-identity"><strong>${e(PRODUCT.brand)}</strong><span>รุ่น : ${e(PRODUCT.model)}</span></div><div><small>ประเภท</small><strong>${e(PRODUCT.type)}</strong><span>หัวปากกา : ${e(PRODUCT.nib)}</span></div><div><small>พื้นที่พิมพ์ (Print Area)</small><strong>${PRODUCT.printWidthMm} × ${PRODUCT.printHeightMm} mm</strong></div><div><small>ความยาวด้าม</small><strong>${PRODUCT.lengthMm} mm</strong></div><div><small>กระบวนการพิมพ์</small><strong>${e(productionMethod(job()))}</strong><span>${e(printInkSummary(job()).label)}</span></div></div>`;}
function pen(v,small=false,side=printSide(job())){
  const j=job(),selected=side===printSide(j);
  const showArtwork=selected&&['barrel','barrel-standard'].includes(position(j).safe.locationId);
  const label=PRINT_SIDE_OPTIONS.find(option=>option.value===side).label;
  return `<div class="pen-preview ${small?'mini':''}" role="img" aria-label="${e(label)} · สี ${e(v.name)}">
    <img class="pen-photo${side==='standard'?' pen-photo-flipped':''}" data-sticker-photo="${e(v.id)}" src="${jobPhoto(v,j)}" alt="">
    ${showArtwork?`<img class="pen-mark" src="${svgDataUri(artworkSvg(j,v.id))}" alt="">`:''}
  </div>`;
}
function actualArtwork(vId,{compact=false}={}){
  const j=job(),p=position(j),f=p.safe;
  return `<div class="actual-art-card"><div class="section-mini">พื้นที่งานพิมพ์ <span>หน่วยมิลลิเมตร</span></div>
  <div class="measure-width"><span></span><b>${f.outerWidth} มม.</b><span></span></div>
  ${compact?`<div class="area-scale">${scaleRuler(f.outerWidth,5,'ไม้บรรทัดพื้นที่พิมพ์')}</div>`:''}
  <div class="artboard-frame" data-drag-area="1" title="ลากเพื่อเลื่อนแบบในกรอบปลอดภัย" style="aspect-ratio:${f.outerWidth}/${f.outerHeight}">
    <img id="artboard-image" src="${svgDataUri(artworkSvg(j,vId,-1,{guides:true}))}" alt="ภาพตัวอย่างพื้นที่พิมพ์และกรอบปลอดภัย" draggable="false">
  </div>
  <div class="measure-bottom"><span>กรอบนอกสูง ${f.outerHeight} มม.</span><strong data-composition-size>${p.width.toFixed(2)} × ${p.height.toFixed(2)} มม.</strong></div>
  ${compact?'':frameSummary(j)}
  <p class="tiny-info">เส้นประสีน้ำเงินคือกรอบปลอดภัย · ภาพบนจอไม่ใช่ขนาดจริง 1:1</p></div>`;
}
function allPens(){const a=activeVariants(job());return `<div class="pens-list">${a.length?a.map(v=>`<button class="pen-list-item ${job().selectedVariant===v.id?'focused':''}" data-action="focus-variant" data-variant="${v.id}">${pen(v)}<span>${e(v.en)} · ${e(currentInkNames(v))}</span></button>`).join(''):'<div class="empty-state">ยังไม่ได้เลือกสีด้าม</div>'}</div>`;}
function photoPanel(){const j=job(),a=activeVariants(j),focused=a.find(v=>v.id===j.selectedVariant)||a[0]||PRODUCT.variants[0];return `<section class="preview-card panel"><div class="preview-toolbar"><div class="tab-group"><button class="${previewMode==='all'?'on':''}" data-action="preview-mode" data-value="all">${icon('dashboard',16)} ตัวอย่างรวม (${a.length} สี)</button><button class="${previewMode==='single'?'on':''}" data-action="preview-mode" data-value="single">${icon('bag',16)} ดูทีละสี</button><button class="${previewMode==='actual'?'on':''}" data-action="preview-mode" data-value="actual">${icon('ruler',16)} พื้นที่พิมพ์ (1:1)</button></div><div class="zoom-tools"><button data-action="zoom-minus" aria-label="Zoom out">−</button><span>${zoom}%</span><button data-action="zoom-plus" aria-label="Zoom in">+</button></div></div><div class="preview-body ${previewMode}"><div class="product-stage">${previewMode==='all'?allPens():previewMode==='single'?`<div class="single-pen">${pen(focused)}<p>สีด้าม: ${e(focused.name)} / ${isEngraving(j)?'Engraving · ไม่ใช้หมึก':'สีสกรีน: '+e(currentInkNames(focused))}</p></div>`:`<div class="actual-large">${actualArtwork(focused.id)}</div>`}</div><div class="technical-rail">${previewMode==='actual'?`<div class="tech-note"><b>Drag to Position</b><p>สามารถลากตำแหน่งโลโก้ภายใน Print Area ได้</p></div>`:actualArtwork(focused.id)}<div class="art-data"><h4>ข้อมูล Artwork</h4><div><span>ขนาดแบบ (กว้าง × สูง)</span><b>${position(j).width.toFixed(2)} × ${position(j).height.toFixed(2)} mm</b></div>${isEngraving(j)?'<div><span>เทคนิคการผลิต</span><b>Engraving</b></div>':`<div><span>จำนวนสีสกรีน</span><b>${e(printInkSummary(j).label)}</b></div><div><span>สีสกรีน (${e(focused.en)})</span><span class="ink-dots">${variantInks(j,focused.id).map(x=>`<i style="background:${ink(x).hex}" title="${e(ink(x).name)}"></i>`).join('')}</span></div>`}<div class="good-status">${icon('check',17)} จัดวางอยู่ในกรอบ ไม่ใช่ผลอนุมัติผลิต</div></div></div></div>${stickerStatus(j)}</section>`;}
function variantRow(v){const j=job(),p=j.variants[v.id],enabled=p.enabled,inks=isEngraving(j)?[]:variantInks(j,v.id),isCustom=!isEngraving(j)&&!j.sameInk;return `<div class="variant-row ${enabled?'':'off'}"><label class="variant-name"><input type="checkbox" data-variant-toggle="${v.id}" ${enabled?'checked':''}/><span class="swatch" style="background:${v.swatch}"></span><span>${e(v.name)} <small>(${e(v.en)})</small></span></label><div class="variant-inks">${inks.map(id=>`<span class="mini-ink" title="${e(ink(id).name)}" style="background:${ink(id).hex}"></span>`).join('')}<span class="ink-caption">${isEngraving(j)?'ไม่ใช้หมึก':e(inks.map(x=>ink(x).short).join(' / '))}</span>${isCustom?`<button class="mini-edit" data-action="edit-variant" data-variant="${v.id}">แก้ไข</button>`:''}</div><input type="number" min="0" max="999999" step="1" data-qty="${v.id}" value="${Number(p.qty)||0}" ${!enabled?'disabled':''} aria-label="จำนวน ${e(v.name)}"/></div>${j.editingVariant===v.id&&isCustom?`<div class="variant-custom-config">${Array.from({length:j.inkCount},(_,i)=>inkSlot(j,i,v.id)).join('')}</div>`:''}`;}
function variantsPanel(){const j=job(),a=activeVariants(j),qty=a.reduce((s,v)=>s+(Number(j.variants[v.id].qty)||0),0);return `<section class="variant-card panel"><div class="card-title-row"><h3 id="variants-heading" tabindex="-1">จัดการสีด้าม <span>(Colour Variants)</span></h3>${pill(`เลือก ${a.length} สีด้าม`,'blue')}</div>${isEngraving(j)?'<p class="inline-help">Engraving ไม่ใช้หมึก เลือกเฉพาะสีด้ามและจำนวน</p>':`<div class="mode-options"><label class="mode-choice ${j.sameInk?'chosen':''}"><input type="radio" name="inkmode" value="same" ${j.sameInk?'checked':''}/><div><b>ใช้ Artwork / สีสกรีนเดียวกัน</b><small>แชร์ขนาด ตำแหน่ง และสีหมึก</small></div></label><label class="mode-choice ${!j.sameInk?'chosen':''}"><input type="radio" name="inkmode" value="custom" ${!j.sameInk?'checked':''}/><div><b>กำหนดสีสกรีนแต่ละด้าม</b><small>เปลี่ยนเฉด Ink ต่อสีด้าม</small></div></label></div><div class="ink-settings"><div class="inline-head"><b>จำนวนหมึกที่ตั้งไว้</b><div class="segments">${[1,2,3].map(n=>`<button data-action="ink-count" data-count="${n}" class="${n===j.inkCount?'active':''}">${n} สี</button>`).join('')}</div></div>${j.sameInk?`<div class="shared-ink-list">${Array.from({length:j.inkCount},(_,i)=>inkSlot(j,i)).join('')}</div>`:`<p class="inline-help">กด “แก้ไข” ในรายการสีด้ามเพื่อกำหนดสีหมึก 1–${j.inkCount} รายการสำหรับแต่ละสี</p>`}<p class="ink-count-status" data-ready="${printInkSummary(j).kind==='matched'}"><strong>${e(printInkSummary(j).label)}</strong> · ${e(printInkSummary(j).detail)}</p></div>`}<div class="variant-header"><span><label><input type="checkbox" id="select-all-variants" ${a.length===PRODUCT.variants.length?'checked':''}> สีด้าม (Barrel)</label></span><span>${isEngraving(j)?'เทคนิคการผลิต':'สีสกรีน (Ink)'}</span><span>จำนวน</span></div><div class="variants-scroll">${PRODUCT.variants.map(variantRow).join('')}</div><div class="variant-total"><span>รวมจำนวน</span><strong>${qty.toLocaleString('en-US')} ด้าม</strong></div><div class="small-footnote">สีตัวสินค้าเป็นภาพจำลองสำหรับทดสอบ UX ไม่ใช่รหัสสี SKU ที่ยืนยัน</div></section>`;}
function reviewSheetThumbnail(j,b){
  const selected=activeVariants(j),layout=position(j),focus=selected.find(v=>v.id===j.selectedVariant)||selected[0];
  const field=(label,value)=>`<div><b>${e(label)}</b><span>${e(value||'')}</span></div>`;
  const plan=selected.length?artworkSheetPlan(j):null;
  if(!selected.length)return '<div class="empty-state">เลือกสีด้ามปากกาเพื่อดูตัวอย่างเอกสาร</div>';
  return `<div class="sheet-preview" data-sheet-preview>
  <canvas hidden role="img" aria-label="ตัวอย่าง Artwork สัดส่วน A4"></canvas>
  <div class="review-sheet-mini" aria-label="ตัวอย่างโครงเอกสาร Artwork">
    <div class="review-sheet-head"><div>${b?brandLogoSmall(b):'<b>SCCUSTOM</b>'}</div><strong>ARTWORK FOR ${e(String(PRODUCT.printProcess).toUpperCase())}</strong></div>
    <div class="review-sheet-fields">${field('Customer Name :',j.customer)}${field('Representative :',j.representative)}${field('P.O.#',j.po)}${field('EXT.#',j.ext)}<div class="review-sheet-product">${field('Product :',PRODUCT.name)}</div>${field('Size :',layout.width?layout.width.toFixed(2)+' × '+layout.height.toFixed(2)+' mm':'—')}${field('Sticker :',stickerHandlingLabel(j))}</div>
    <div class="review-sheet-colour"><b>${isEngraving(j)?'Production Method :':'Colour Process :'}</b><span>${isEngraving(j)?'Engraving · No ink':e(PRODUCT.printProcess)+' · '+e(printInkSummary(j).label)}</span>${(plan?.inkGroups||[]).map(g=>`<span>${plan.inkGroups.length>1?e(g.colors.join(', '))+': ':''}${g.inks.map(c=>`<i style="background:${e(c.hex)}"></i>${e(c.short)}`).join(' ')}</span>`).join('')}</div>
    <div class="review-sheet-actual"><b>Actual Size 1:1</b><div>${focus&&layout.parts.length?`<img src="${svgDataUri(artworkSvg(j,focus.id))}" alt="Artwork"><small>${layout.width.toFixed(2)} × ${layout.height.toFixed(2)} mm</small>`:'—'}</div></div>
    <div class="review-sheet-pens">${selected.map(v=>pen(v,true)).join('')}</div>
    <small class="review-sheet-note">Print PDF at 100% / Actual Size</small>
  </div></div>${stickerStatus(j)}`;
}
async function paintSheetPreviews(j,previews){
  if(!previews.length||job()!==j)return;
  try{
    const sheet=await renderDraft(artworkSheetPlan(j),'pdf',null,5);
    for(const preview of previews){
      if(!preview.isConnected)continue;
      const canvas=preview.querySelector('canvas');
      canvas.width=sheet.width;canvas.height=sheet.height;
      canvas.getContext('2d').drawImage(sheet,0,0);
      preview.querySelector('.review-sheet-mini').hidden=true;
      canvas.hidden=false;
    }
  }catch{
    // Keep the document information available if a product photo fails to load.
  }
}
function templatePreview(){
  const j=job(),brand=brandLogos.get(j.brandId);
  return `<section class="template-preview panel" aria-label="Artwork Document Preview">
    <div class="template-header">
      <span><strong>ตัวอย่างเอกสาร</strong><small>Artwork Document Preview</small></span>
      <span class="preview-only-badge">${icon('eye',14)} Preview only</span>
    </div>
    ${reviewSheetThumbnail(j,brand)}
    ${documentBrandHint(j)}
    <p class="preview-print-note">Preview เท่านั้น · ตรวจ PDF 100% ก่อนผลิต</p>
  </section>`;
}
function artworkPreviewDialog(){
  const j=job(),brand=brandLogos.get(j.brandId);
  return `<div class="artwork-preview-overlay" data-artwork-preview-overlay>
    <button type="button" class="artwork-preview-backdrop" data-action="close-preview" aria-label="ปิด Preview"></button>
    <section class="artwork-preview-dialog" role="dialog" aria-modal="true" aria-labelledby="artwork-preview-title">
      <header class="artwork-preview-dialog-head">
        <div><small>LIVE ARTWORK PREVIEW</small><h2 id="artwork-preview-title">ดูตัวอย่างเอกสาร</h2></div>
        <button type="button" class="artwork-preview-close" data-action="close-preview" aria-label="ปิดหน้าต่าง Preview">${icon('x',20)}</button>
      </header>
      <div class="artwork-preview-dialog-body">
        <div class="artwork-preview-paper">${reviewSheetThumbnail(j,brand)}</div>
        <aside class="artwork-preview-summary">
          <span class="preview-only-badge">${icon('eye',15)} PREVIEW ONLY</span>
          <h3>${e(j.customer||'ยังไม่ระบุชื่อลูกค้า')}</h3>
          <p>${e(PRODUCT.brand)} ${e(PRODUCT.model)} · Rev. ${e(j.revision)}</p>
          <dl><div><dt>Job ID</dt><dd>${e(j.id)}</dd></div><div><dt>สถานะ</dt><dd>${e(j.status)}</dd></div><div><dt>ขนาด Artwork</dt><dd>${position(j).width.toFixed(2)} × ${position(j).height.toFixed(2)} mm</dd></div></dl>
          <p class="preview-notice">ภาพจำลองสำหรับตรวจองค์ประกอบเท่านั้น ไม่ใช่ PDF ขนาดจริงหรือไฟล์ Production</p>
          <button type="button" class="primary-btn preview-go-export" data-action="goto-step" data-step="4">ไปหน้าตรวจแบบ / Export ${icon('arrow',17)}</button>
        </aside>
      </div>
    </section>
  </div>`;
}
const PRINT_SIDE_OPTIONS=Object.freeze([
  {value:'standard', label:'ฝั่งโลโก้เดิม', description:'ด้านที่มีโลโก้เดิม'},
  {value:'opposite', label:'ฝั่งตรงข้ามโลโก้เดิม', description:'ด้านตรงข้ามโลโก้เดิม'}
]);
const printSideLabel=j=>PRINT_SIDE_OPTIONS.find(option=>option.value===printSide(j)).label;
function sideChooser(j,{preview=false}={}){
  const side=printSide(j),group=preview?'preview-print-side':'product-print-side';
  return `<fieldset class="print-side-options">
    <legend>ด้านที่ต้องการพิมพ์</legend>
    ${PRINT_SIDE_OPTIONS.map(({value,label,description})=>`<label for="${group}-${value}">
      <input type="radio" id="${group}-${value}" name="${group}" value="${value}" data-print-side="1"${side===value?' checked':''}>
      <span>${e(label)} <small>(หรือ ${e(description)})</small></span>
    </label>`).join('')}
  </fieldset>`;
}
function productStep(){
  const j=job(),catalog=productCatalog(),brandName=pendingBrand||PRODUCT.brand;
  const byBrand=catalog.filter(p=>p.brand===brandName);
  const selected=byBrand.find(p=>p.id===j.productId);
  const modelOptions=byBrand.map(p=>`<option value="${e(p.id)}"${p===selected?' selected':''}>${e(p.model+' — '+p.nib)}</option>`).join('');
  const orderField=(name,label,placeholder)=>`<label><span>${label}</span><input data-field="${name}" value="${e(j[name])}" placeholder="${placeholder}"/></label>`;
  const method=productionMethod(j), engraving=method==='Engraving', verified=!engraving&&selected?.verified;
  const spec=(glyph,label,value)=>`<div class="product-spec-item"><dt>${icon(glyph,19)}<span>${label}</span></dt><dd>${e(value)}</dd></div>`;
  return `<section class="form-page panel order-product-page"><div class="form-heading"><div class="round-icon">${icon('bag',22)}</div><div><h2>ข้อมูลสินค้าและคำสั่งงาน</h2><p>เลือกแบรนด์และรุ่นจาก Product Master และระบุรายละเอียดใบสั่งงาน</p></div></div>
  <div class="order-product-layout">
    <section class="order-product-card order-information" aria-labelledby="order-information-title">
      <h3 id="order-information-title">ข้อมูลคำสั่งงาน (Order Information)</h3>
      <div class="order-product-fields">
        ${orderField('customer','ชื่อลูกค้า / บริษัท (Customer Name)','พิมพ์ชื่อลูกค้า หรือชื่อบริษัท')}
        ${orderField('representative','ผู้ขอใช้บริการ (Representative)','ระบุชื่อผู้ขอใช้บริการ')}
        ${orderField('departmentCode','รหัสแผนก (Department Code)','ระบุรหัสแผนก')}
        <div class="order-reference-fields">
          ${orderField('po','เลขที่ใบสั่งซื้อ (P.O. Number)','PO / เลขที่ใบสั่งซื้อ')}
          ${orderField('ext','เลขอ้างอิง (EXT. / Reference)','Reference')}
        </div>
      </div>
      ${trackerEndpoint(TEAM_TRACKER_ENDPOINT)?'<p class="small-footnote">เมื่อกดบันทึกร่าง ระบบส่งเฉพาะเลขงาน รุ่นสินค้า และชื่อ Representative เข้าทะเบียนทีม ไม่ส่งชื่อลูกค้าหรือไฟล์</p>':''}
    </section>
    <section class="order-product-card product-master" aria-labelledby="product-master-title">
      <h3 id="product-master-title">ข้อมูลสินค้า (Product Master)</h3>
      <div class="order-product-fields">
        <label><span>แบรนด์สินค้า (Brand)</span>${select(CATALOG_BRANDS.map(b=>({value:b.name,label:b.name})),brandName,'data-product-brand="1"')}</label>
        <label><span>รุ่นปากกา (Model)</span><select data-product="1"${byBrand.length?'':' disabled'}><option value="" disabled${!selected?' selected':''}>${byBrand.length?'เลือกรุ่นปากกา':'ยังไม่มีสินค้าในแบรนด์นี้'}</option>${modelOptions}</select></label>
      </div>
      <section class="product-spec-card" aria-labelledby="product-spec-title">
        <h4 id="product-spec-title">ข้อมูลสเปกสินค้า (Auto-filled)</h4>
        ${selected?`<dl class="product-spec-grid">
          ${spec('pen','ประเภทหัวปากกา',selected.nib)}
          <div class="product-spec-item product-method"><dt>${icon('layers',19)}<label for="production-method">ระบบการพิมพ์</label></dt><dd>${select(PRODUCTION_METHODS.map(value=>({value,label:value})),method,'id="production-method" data-production-method="1"')}</dd></div>
          ${spec('ruler',engraving?'พื้นที่อ้างอิงสำหรับจัดแบบ':'พื้นที่สกรีน',selected.printWidthMm+' × '+selected.printHeightMm+' mm')}
          ${spec('pen','ความยาวปากกา',selected.lengthMm+' mm')}
          <div class="product-spec-item product-print-side"><dt>${icon('pen',19)}<span>ตำแหน่งบนตัวด้าม</span></dt><dd>${sideChooser(j)}</dd></div>
          <div class="product-spec-item product-sticker"><dt>${icon('sticker',19)}<label for="sticker-handling">ฉลากสินค้า (Sticker)</label></dt><dd>${select(STICKER_HANDLING_OPTIONS,stickerHandling(j),'id="sticker-handling" data-sticker-handling="1"')}</dd></div>
        </dl>${stickerStatus(j)}${engraving||verified?`<p class="product-spec-status ${verified?'spec-verified':'spec-review'}">${icon(verified?'check':'alert',18)}<span>${engraving?'Engraving: ขนาดตัวอย่างเท่านั้น ต้องให้โรงงานยืนยันสเปก':'ยืนยันสเปกแล้ว'}</span></p>`:''}`
        :byBrand.length?'<p class="product-spec-empty">เลือกรุ่นเพื่อดูสเปกสินค้า</p>':`<p class="product-spec-empty">แบรนด์นี้ยังไม่มี Product Master กรุณาเพิ่มที่หน้าคลังสินค้า / Admin ก่อน</p><button type="button" class="outline-btn" data-action="go-view" data-view="library">ไปเพิ่มสินค้า</button>`}
      </section>
    </section>
  </div></section>`;
}

function textEditorControls(j){
  const t=j.textArtwork||{};
  const tracking=Math.max(0,Math.min(.35,Number(t.trackingEm)||0));
  const family=ARTWORK_FONTS.includes(t.family)?t.family:'Prompt';
  const weight=[400,500,700].includes(+t.weight)?String(+t.weight):'700';
  const count=textLineCount(t),rows=textRows(t);
  return `<div class="text-editor">
    <fieldset class="text-line-picker">
      <legend>จำนวนบรรทัด</legend>
      <div>${[1,2,3].map(n=>`<label><input type="radio" name="print-line-count" data-text-line-count value="${n}"${n===count?' checked':''}><span>${n} บรรทัด</span></label>`).join('')}</div>
    </fieldset>
    ${count===3?`<p class="text-line-warning" role="status">${icon('alert',17)} <span><strong>ข้อความ 3 บรรทัดอาจเล็กมาก</strong> เสี่ยงสกรีนแล้วอ่านยาก ควรตรวจตัวอย่างที่ขนาดจริงก่อนส่งผลิต</span></p>`:''}
    ${Array.from({length:count},(_,i)=>`<div class="text-size-row">
      <label class="control-label">${count===1?'ข้อความที่จะพิมพ์':`ข้อความบรรทัดที่ ${i+1}`} <input type="text" maxlength="120" data-text-value="${i+1}" value="${e(rows[i]||'')}" placeholder="พิมพ์ข้อความไทยหรืออังกฤษ"></label>
      <label class="control-label">ขนาด (%) <input type="number" inputmode="numeric" min="25" max="200" step="1" data-line-size="${i+1}" aria-label="ขนาดฟอนต์บรรทัดที่ ${i+1} (%)" value="${fontLineSize(t.lineSizes?.[i])}"></label>
      <small data-line-mm="${i+1}"></small>
    </div>`).join('')}
    <div class="two-inputs">
      <label>ฟอนต์${select(ARTWORK_FONTS.map(f=>({value:f,label:f})),family,'data-font-family="1"')}</label>
      <label>น้ำหนัก${select([{value:'400',label:'ปกติ'},{value:'500',label:'กลาง'},{value:'700',label:'หนา'}],weight,'data-font-weight="1"')}</label>
    </div>
    <label>ช่องไฟตัวอักษร (%)<input type="number" min="0" max="35" step="1" data-tracking value="${Math.round(tracking*100)}"></label>
    <div class="font-sample" style="font-family:'${family}',sans-serif;font-weight:${weight};letter-spacing:${tracking}em">${fontSample(t)}</div>
    <p class="small-footnote" data-outline-status role="status">${e(textOutlineStatus(j))}</p>
    <button type="button" class="outline-btn full" data-action="apply-catalog-font"${t.customFont||outlineStates.get(j)?.retry?'':' hidden'}>${icon('pen',16)} ใช้ฟอนต์ที่เลือกกับแบบ</button>
    <input id="outline-font-file" type="file" accept=".ttf,.otf,font/ttf,font/otf" hidden>
    <button type="button" class="text-link" data-action="outline-font">แปลงข้อความเป็นเส้นเวกเตอร์จากไฟล์ TTF / OTF</button>
  </div>`;
}
function fontSample(spec){
  const rows=printableRows(spec);
  return rows.length?rows.map(row=>`<span style="display:block;font-size:${row.size}%">${e(row.text)||'&nbsp;'}</span>`).join(''):'ตัวอย่างข้อความ';
}
function studioIdentity(j){
  const customer=j.customer?.trim();
  return `<section class="studio-identity" aria-label="ข้อมูลงาน">
    <div class="studio-identity-main">
      <div class="studio-kicker">SCCUSTOM / PRINT STUDIO</div>
      <h1 id="studio-heading" tabindex="-1">จัดแบบพิมพ์</h1>
      <p>${e(customer||'ยังไม่ระบุชื่อลูกค้า')} <span aria-hidden="true">·</span> ${e(j.id)} <span aria-hidden="true">·</span> ${e(PRODUCT.brand)} ${e(PRODUCT.model)}</p>
    </div>
    <div class="studio-identity-meta">
      <div class="studio-save"><span class="studio-save-state" data-studio-save>${studioSaveLabel()}</span>
        <button type="button" class="outline-btn" data-action="save">${icon('save',17)} บันทึกร่าง</button></div>
    </div>
  </section>`;
}
function studioSaveLabel(){return localSaveState==='saved'?'บันทึกในเครื่องแล้ว':localSaveState==='failed'?'บันทึกในเครื่องไม่สำเร็จ':'ยังไม่ได้บันทึก';}
function studioSetup(j,variants,focused){
  return `<section class="panel studio-setup" aria-labelledby="studio-setup-title">
    <h2 id="studio-setup-title">ตั้งค่างาน</h2>
    <div class="studio-segment">${sideChooser(j,{preview:true})}</div>
    <div class="studio-segment">
      <div class="studio-field-heading"><h3>รุ่นปากกา</h3><button class="text-link" data-action="goto-step" data-step="1">เปลี่ยนรุ่น</button></div>
      <strong>${e(PRODUCT.brand)} ${e(PRODUCT.model)}</strong><p class="small-footnote">${e(PRODUCT.type)} · ${e(PRODUCT.printProcess)}</p>
    </div>
    <div class="studio-segment">
      <div class="studio-field-heading"><h3>สีด้ามที่แสดง</h3><button class="text-link" data-action="goto-step" data-step="2">แก้สีและจำนวน</button></div>
      ${variants.length?`<div class="studio-swatches" role="group" aria-label="เลือกสีด้ามในภาพตัวอย่าง">
        ${variants.map(v=>`<button type="button" data-action="studio-variant" data-variant="${e(v.id)}" aria-label="${e(v.name)}" aria-pressed="${v.id===focused.id}" title="${e(v.name)}"><span class="swatch" style="background:${/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.swatch)?v.swatch:'#8ca0b5'}"></span></button>`).join('')}
      </div><p class="small-footnote">${e(focused.name)} · เลือกในงาน ${variants.length} สี</p>`:'<p class="small-footnote">ยังไม่เลือกสีด้าม · ภาพที่เห็นเป็นตัวอย่างเท่านั้น</p>'}
    </div>
  </section>`;
}
function scaleRuler(mm,major=10,label='ไม้บรรทัด (mm)'){
  const len=validLength(mm);if(!len)return '';
  const ticks=rulerTicks(len,major),height=8,viewWidth=len;
  // Each tick is anchored to the same image/print-area width. Physical sizing is applied only in 1:1 mode.
  return `<svg class="print-scale-ruler" role="img" aria-label="${e(label)} ${len} mm" viewBox="0 0 ${viewWidth} ${height}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><line x1="0" x2="${len}" y1="7.7" y2="7.7" stroke="#171717" vector-effect="non-scaling-stroke"/>${ticks.map(t=>`<line x1="${t.pos}" x2="${t.pos}" y1="${t.major?3.4:t.medium?4.7:6.3}" y2="7.7" stroke="#171717" stroke-width="${t.major?1.2:.65}" vector-effect="non-scaling-stroke"/>`).join('')}</svg><div class="ruler-labels">${ticks.filter(t=>t.major).filter(t=>t.pos===0||t.pos===len||len-t.pos>=major*.45).map(t=>`<span style="left:${t.pos/len*100}%" class="${t.pos===0?'start':t.pos===len?'end':''}">${Number(t.pos.toFixed(2))}</span>`).join('')}<small>mm</small></div>`;
}
function physicalScale(j,focused){
  checkScale();
  const p=position(j),f=p.safe,rate=screenRate,len=validLength(PRODUCT.lengthMm),
    w=mmToPx(f.outerWidth,rate),h=mmToPx(f.outerHeight,rate);
  return `<div class="studio-canvas studio-canvas-physical">
    <div class="physical-control"><div><strong>ตรวจขนาด 1:1</strong><span class="scale-state ${scaleConfirmed?'confirmed':''}">${scaleConfirmed?'สอบเทียบแล้ว':'ยังไม่สอบเทียบ'}</span></div><p>วัดเส้นด้านล่างด้วยไม้บรรทัดจริง ต้องตรง 50 mm</p>
      <div class="calibration-scroll"><div class="calibration-bar" style="width:${mmToPx(CALIBRATION_MM,rate)}px"><span>0</span><span>50 mm</span></div></div>
      <div class="calibration-actions"><label>วัดได้ (mm) <input data-scale-measured type="number" min="10" max="150" step=".1" inputmode="decimal" placeholder="50" aria-label="ความยาวเส้นที่วัดได้จริง"></label><button type="button" data-action="scale-adjust">ปรับเทียบ</button><button type="button" data-action="scale-confirm">ยืนยันว่าตรง 50 mm</button><button type="button" data-action="scale-reset" title="รีเซ็ตการสอบเทียบ">รีเซ็ต</button></div>
      <p class="scale-help">${scaleConfirmed?'ยืนยันแล้ว · สอบเทียบใหม่เมื่อเปลี่ยนจอหรือ Zoom':scaleAdjusted?'ปรับแล้ว · วัดเส้นใหม่และยืนยันเมื่อได้ 50 mm':'ขนาดบนจอเป็นค่าประมาณจนกว่าจะยืนยัน 50 mm'}</p>
    </div>
    <div class="physical-group"><div class="physical-title"><b>พื้นที่พิมพ์จริง</b><span>${f.outerWidth} × ${f.outerHeight} mm</span></div><div class="physical-scroll"><div class="physical-print" style="width:${w}px">
      ${scaleRuler(f.outerWidth,10,'ไม้บรรทัดพื้นที่พิมพ์')}
      <div class="physical-artwork" style="width:${w}px;height:${h}px"><img id="physical-artboard-image" src="${svgDataUri(artworkSvg(j,focused.id))}" alt="Artwork ในพื้นที่พิมพ์ ขนาดตามการสอบเทียบหน้าจอ"></div>
      </div></div><p class="physical-dim">ขนาดแบบ <strong data-composition-size>${p.width.toFixed(2)} × ${p.height.toFixed(2)} มม.</strong></p></div>
    ${len?`<div class="physical-group"><div class="physical-title"><b>ตัวด้าม (ภาพจำลอง)</b><span>${len} mm</span></div><div class="physical-scroll"><div class="physical-pen" style="width:${mmToPx(len,rate)}px">${scaleRuler(len,20,'ไม้บรรทัดความยาวด้าม')}${pen(focused)}</div></div></div>`:''}
    <p class="physical-disclaimer">ตรวจขนาดงานจาก Artwork และ Product Master · ภาพถ่ายด้ามเป็นภาพจำลอง ไม่ใช่ชิ้นงานจริง</p>
  </div>`;
}
function printSideComparison(j,variant){
  const selected=printSide(j);
  const ruler=()=>scaleRuler(PRODUCT.lengthMm,20,'ไม้บรรทัดความยาวด้าม (ภาพขยาย)');
  return `<div class="pen-scale-wrap pen-side-comparison">
    ${['opposite','standard'].map(side=>{
      const original=side==='standard';
      const option=PRINT_SIDE_OPTIONS.find(item=>item.value===side);
      return `<figure class="pen-side-figure" data-pen-side="${side}">
        ${original?'':ruler()}
        ${pen(variant,false,side)}
        ${original?ruler():''}
        <figcaption><span class="pen-side-dot" aria-hidden="true"></span><strong>${e(option.label)}</strong>${selected===side?'<span class="pen-side-active">ฝั่งที่เลือก</span>':''}</figcaption>
      </figure>`;
    }).join('')}
  </div>`;
}
function studioPreview(j,focused){
  const f=position(j).safe,z=studioMode==='area',physical=studioMode==='physical';
  const sample=j.logo?.sourceType==='demo';
  return `<section class="panel studio-preview" aria-labelledby="studio-preview-title">
    <div class="studio-preview-header">
      <div><h2 id="studio-preview-title">ดูชิ้นงาน</h2><p>${e(PRODUCT.brand)} ${e(PRODUCT.model)} · ${e(focused.name)}</p></div>
      <div class="studio-preview-toggle" role="group" aria-label="มุมมองภาพตัวอย่าง">
        <button type="button" data-action="studio-view" data-value="product" aria-pressed="${!z&&!physical}">${icon('pen',16)} ดูบนด้าม</button>
        <button type="button" data-action="studio-view" data-value="area" aria-pressed="${z}">${icon('ruler',16)} ขยายพื้นที่พิมพ์</button>
        <button type="button" data-action="studio-view" data-value="physical" aria-pressed="${physical}">${icon('ruler',16)} ตรวจ 1:1</button>
      </div>
    </div>
    ${physical?physicalScale(j,focused):z?`<div class="studio-canvas studio-canvas-area">${actualArtwork(focused.id,{compact:true})}</div>`:
      `<div class="studio-canvas studio-canvas-product">
        <div class="studio-canvas-cap"><span>${e(['barrel','barrel-standard'].includes(f.locationId)?printSideLabel(j):f.locationLabel)}</span><span>${sample?'ภาพจำลอง · แบบตัวอย่าง':'ภาพจำลอง'}</span></div>
        <div class="large-product studio-pen">${['barrel','barrel-standard'].includes(f.locationId)?printSideComparison(j,focused):`<div class="pen-scale-wrap">${scaleRuler(PRODUCT.lengthMm,20,'ไม้บรรทัดความยาวด้าม (ภาพขยาย)')}${pen(focused)}</div>`}</div>
      </div>`}
    <div class="studio-preview-caption">${physical?'ตรวจเทียบหน้าจอเท่านั้น · ยืนยันขนาดจริงที่ไฟล์ PDF 100% ก่อนผลิต':z?'ลากแบบเพื่อเลื่อนภายในกรอบ หรือกรอกพิกัดในแถบปรับแบบ':f.locationId==='barrel-standard'?'ภาพจำลองพลิกด้าม · ตรวจตำแหน่งกับชิ้นงานจริงก่อนผลิต':f.locationId!=='barrel'?'ตำแหน่งนี้ยังไม่มีภาพจำลอง ให้ดูในมุมขยายพื้นที่พิมพ์':'ภาพบนด้ามใช้ดูตำแหน่งโดยประมาณ ไม่ใช่ขนาดจริง 1:1'}</div>${stickerStatus(j)}
  </section>`;
}
function studioInspector(j,mode){
  const source=mode==='both'?j.savedLogo:j.logo;
  const uploaded=source&&source.sourceType!=='demo';
  return `<section class="panel studio-inspector" aria-labelledby="studio-inspector-title">
    <h2 id="studio-inspector-title">ปรับแบบ</h2>
    <div class="studio-segment">
      <h3>สิ่งที่จะพิมพ์บนด้าม</h3>
      <div class="artwork-choice compose-modes" role="group" aria-label="องค์ประกอบงานพิมพ์">
        ${[['logo','โลโก้'],['text','ข้อความ'],['both','โลโก้ + ข้อความ']].map(([id,label])=>`<button type="button" data-action="artwork-mode" data-value="${id}" aria-pressed="${mode===id}" class="${mode===id?'active':''}">${label}</button>`).join('')}
      </div>
    </div>
    <div id="studio-content" class="studio-segment" tabindex="-1">
      <h3>องค์ประกอบบนด้าม</h3>
      ${mode!=='text'?`<button type="button" class="studio-logo-drop" data-action="trigger-logo" data-logo-drop aria-describedby="logo-drop-hint" ${logoUploadPending?'disabled aria-busy="true"':''}>
        <span class="logo-drop-icon">${icon(logoUploadPending?'upload':uploaded?'check':'upload',25)}</span>
        <span class="logo-drop-copy"><strong>${logoUploadPending?'กำลังอ่านไฟล์…':uploaded?'เปลี่ยนไฟล์โลโก้':'ลากไฟล์โลโก้มาวาง'}</strong><small>${uploaded?e(source.name):'หรือคลิกเลือกไฟล์'}</small></span>
        </button><input hidden type="file" id="logo-file" accept="image/svg+xml,.svg,image/png,image/jpeg,image/webp">
        <p id="logo-drop-hint" class="small-footnote logo-drop-hint">${uploaded&&source.vector?'SVG เวกเตอร์ · ':' SVG สำหรับผลิต · PNG/JPG/WebP สำหรับดูแบบ · '}สูงสุด 2.5 MB/ไฟล์</p>`:''}
      ${mode!=='logo'?textEditorControls(j):''}
    </div>
    <div class="studio-segment">${compositionControls(j,{open:studioPanels.has('layout')})}</div>
    <details id="studio-profile" class="studio-disclosure" data-studio-disclosure="profile"${studioPanels.has('profile')?' open':''}>
      <summary>สเปกพื้นที่พิมพ์</summary><div class="studio-details-body">${frameSummary(j)}</div>
    </details>
    <details id="studio-design-review" class="studio-disclosure" data-studio-disclosure="design"${studioPanels.has('design')?' open':''}>
      <summary>${j.designReview?.status==='pending'?'รอ Design ตรวจรายละเอียด':'ส่ง Design ตรวจรายละเอียด'}</summary><div class="studio-details-body">${designReviewControls(j)}</div>
    </details>
  </section>`;
}
function studioStatusMarkup(j){
  const {fit,production}=studioStatus(j);
  return `<div class="studio-status-item"><span class="studio-status-label">ตำแหน่งแบบ</span><span class="studio-flag is-${fit.tone}">${e(fit.label)}</span></div>
    <div class="studio-status-item"><span class="studio-status-label">ไฟล์ผลิต</span><span class="studio-flag is-${production.tone}">${e(production.label)}</span>
      ${production.issueCount&&production.target!=='review'?`<button data-action="studio-resolve" data-target="${e(production.target)}" class="text-link studio-status-link">${e(production.action)}</button>`:''}
    </div>`;
}
function logoEditor(){
  const j=job(),mode=artworkMode(j),variants=activeVariants(j);
  const focused=variants.find(v=>v.id===j.selectedVariant)||variants[0]||PRODUCT.variants[0];
  return `<div class="editor-page studio-page"><main class="studio-shell">
    ${workflowRibbon()}
    <div class="studio-workspace">
      ${studioPreview(j,focused)}
      ${studioInspector(j,mode)}
      ${studioSetup(j,variants,focused)}
    </div>
    <div class="studio-actionbar">
      <div class="studio-status" data-studio-status aria-live="polite">${studioStatusMarkup(j)}</div>
      <button type="button" class="outline-btn" data-action="prev-step">${icon('back',17)} ย้อนกลับ</button>
      <button type="button" class="primary-btn" data-action="studio-next">ถัดไป · เลือกสีด้ามปากกา ${icon('arrow',18)}</button>
    </div>
    ${editorFooter()}
  </main></div>`;
}
function draftExportMessage(j){
  const state=draftExportStates.get(j),th=currentLanguage()==='th';
  if(state?.phase==='busy')return th?'กำลังสร้าง '+state.format+'… กรุณารอสักครู่':'Preparing '+state.format+'… Please wait.';
  if(draftExportBusy)return th?'กำลังสร้างไฟล์ของงานอื่น กรุณารอสักครู่':'Another job is exporting. Please wait.';
  if(state?.phase==='success')return th?'สร้าง '+state.format+' แล้ว · ตรวจไฟล์ใน Downloads':state.format+' is ready · Check your Downloads.';
  if(state?.phase==='error')return th?'สร้าง '+state.format+' ไม่สำเร็จ: '+state.error+' · กดดาวน์โหลดอีกครั้งเพื่อลองใหม่':state.format+' export failed. Check product images and artwork, then retry.';
  if(!activeVariants(j).length)return th?'เลือกสีด้ามอย่างน้อย 1 สีเพื่อดาวน์โหลด':'Select at least one product colour to download.';
  return th?'เลือก PDF หรือ PNG เพื่อดาวน์โหลดฉบับร่าง':'Choose PDF or PNG to download a draft.';
}
function refreshDraftExport(){
  const region=document.querySelector('[data-draft-export-status]');
  if(!region)return;
  region.dataset.state=draftExportBusy?'busy':draftExportStates.get(job())?.phase||'idle';
  region.textContent=draftExportMessage(job());
  document.querySelectorAll('[data-action="draft-export"]').forEach(el=>{
    el.setAttribute('aria-disabled',String(draftExportBusy||el.disabled));
  });
}
function compactIssue(issue){
  const labels={
    variants:'เลือกสีด้าม',profile:'ยืนยันสเปก Print Area',artwork:'ใส่ Artwork ให้ครบ',
    inks:'แก้จำนวนสีหมึก',design:'รอผลตรวจ Design',approval:'ขออนุมัติแบบปัจจุบันใหม่'
  };
  if(issue.code==='text-lines')return issue.text;
  if(issue.code==='vector')return issue.text.includes('ช่องไฟ')?'แปลงข้อความเป็นเส้นใหม่':'ใช้ SVG / Outline text';
  if(!issue.code){
    if(issue.text.includes('ชื่อลูกค้า'))return 'ระบุชื่อลูกค้า';
    if(issue.text.includes('จำนวน 0'))return 'ระบุจำนวนสินค้า';
    if(issue.text.includes('หมึกสีขาว'))return 'ตรวจหมึกขาวบนผิวจริง';
  }
  return labels[issue.code]||issue.text;
}
function proofStep(){
  const j=job(),a=activeVariants(j),p=position(j),issues=preflight(j),ready=canExportProduction(j);
  const listed=issues.filter(i=>!(i.code==='approval'&&(i.text.startsWith('กรุณารับทราบ')||i.text.startsWith('ยังไม่มีการยืนยันว่าลูกค้าอนุมัติ'))));
  return `<div class="review-grid"><section class="panel approval-panel">
    <div class="review-heading-row">
      <h3 id="review-heading" tabindex="-1">ตรวจแบบก่อนส่ง</h3>
      <button type="button" class="primary-btn artwork-email-cta" data-action="open-artwork-email" aria-controls="artwork-email-panel" aria-expanded="${Boolean(mailDrafts.get(j)?.open)}">${icon('mail',18)} ส่งไฟล์ทางอีเมล</button>
    </div>
    <div class="review-metrics"><span>${icon('ruler',15)} ขนาดอาร์ตเวิร์ค ${p.parts.length?p.width.toFixed(2)+' × '+p.height.toFixed(2)+' mm':'—'}</span><span>${icon('pen',15)} ${a.length} สีด้าม</span></div>
  </section><section class="panel output-panel"><h3>Export</h3>
  <div class="output-actions draft-output export-card-grid" role="group" aria-label="ไฟล์ฉบับร่างสำหรับตรวจแบบ"><button type="button" class="action-card export-card export-card--draft-pdf" data-action="draft-export" data-format="pdf" aria-describedby="draft-export-status" aria-disabled="${draftExportBusy||!a.length}" ${a.length?'':'disabled'}><span class="export-icon-badge">${icon('file',21)}</span><span><b>Draft PDF</b><small>A4 · PDF</small></span>${icon('arrow',17)}</button><button type="button" class="action-card export-card export-card--draft-png" data-action="draft-export" data-format="png" aria-describedby="draft-export-status" aria-disabled="${draftExportBusy||!a.length}" ${a.length?'':'disabled'}><span class="export-icon-badge">${icon('image',21)}</span><span><b>Draft PNG</b><small>ภาพ PNG</small></span>${icon('arrow',17)}</button><button data-action="proof" ${documentGate(job())} class="action-card export-card export-card--proof"><span class="export-icon-badge">${icon('file',24)}</span><span><b>Customer Proof PDF</b><small>A4 · ต้องเลือกแบรนด์</small></span>${icon('arrow',17)}</button></div><p id="draft-export-status" class="draft-export-status" data-draft-export-status data-state="${draftExportBusy?'busy':draftExportStates.get(j)?.phase||'idle'}" role="status" aria-live="polite" aria-atomic="true">${e(draftExportMessage(j))}</p>
  <section class="production-options" aria-labelledby="production-heading">
    <h4 id="production-heading">ไฟล์ผลิตและการตรวจสอบสำหรับทีม</h4>
    ${listed.length?`<ul class="compact-checks">${listed.map(i=>`<li class="${i.level==='block'?'block':'warn'}" title="${e(i.text)}">${icon('alert',15)} <span>${e(compactIssue(i))}</span></li>`).join('')}</ul>`:''}
    <div class="approval-box compact-approval"><label><input type="checkbox" data-ack="1" ${j.ackNotes?'checked':''}> รับทราบข้อควรระวัง</label><label><input type="checkbox" data-approved="1" ${j.customerApproved?'checked':''}> ลูกค้าอนุมัติ Rev. ${j.revision}</label></div>
    <div class="output-actions export-card-grid"><button data-action="prod-pdf" ${isEngraving(j)?'disabled':documentGate(j)} class="action-card export-card export-card--spec"><span class="export-icon-badge">${icon('file',24)}</span><span><b>Production Spec PDF</b><small>${isEngraving(j)?'รอยืนยันสเปกโรงงาน':'สเปกผลิต'}</small></span>${icon('arrow',17)}</button><button data-action="prod-svg" class="action-card export-card export-card--svg ${!ready?'disabled':''}" aria-disabled="${!ready}"><span class="export-icon-badge">${icon('layers',24)}</span><span><b>Production SVG 1:1</b><small>เวกเตอร์ · mm</small></span>${icon('download',17)}</button><button data-action="prod-zip" class="action-card export-card export-card--zip ${!ready?'disabled':''}" aria-disabled="${!ready}"><span class="export-icon-badge">${icon('download',24)}</span><span><b>Production ZIP</b><small>แยกสีหมึก</small></span>${icon('download',17)}</button></div>
  </section>
  <details class="review-note"><summary>${icon('info',15)} วิธีพิมพ์ PDF</summary><p>พิมพ์ 100% / Actual Size ปิด Fit to Page แล้ววัดขนาดบนเอกสาร</p></details>
  ${artworkEmailForm(j,a.length,ready)}
  </section></div>`;
}

function artworkEmailForm(j,hasVariants,ready){
  const state=mailDrafts.get(j)||{};
  const formats=state.formats||['pdf'];
  return `<section id="artwork-email-panel" class="artwork-email" aria-labelledby="artwork-email-heading"${state.open?'':' hidden'}>
    <h4 id="artwork-email-heading" tabindex="-1">ส่งอาร์ตเวิร์คทางอีเมล</h4>
    <form data-artwork-email>
      <label>ชื่อผู้รับ<input type="text" name="recipientName" autocomplete="off" maxlength="120" value="${e(state.name??j.customer??'')}" required></label>
      <label>อีเมลผู้รับ<input type="email" name="to" inputmode="email" autocapitalize="off" maxlength="254" value="${e(state.to||'')}" required></label>
      <small>เลือกบัญชีผู้ส่งที่ได้รับอนุญาตในหน้าต่าง Google</small>
      <fieldset><legend>ไฟล์แนบ</legend>
        <label><input type="checkbox" name="format" value="pdf"${formats.includes('pdf')?' checked':''}> AW (PDF)</label>
        <label><input type="checkbox" name="format" value="png"${formats.includes('png')?' checked':''}> PNG</label>
        <label><input type="checkbox" name="format" value="svg"${formats.includes('svg')&&ready?' checked':''}${ready?'':' disabled'}> SVG 1:1</label>
      </fieldset>
      ${ready?'':'<small>SVG 1:1 เปิดให้แนบเมื่อผ่านการตรวจไฟล์ผลิต</small>'}
      <button type="submit" name="delivery" value="gmail" class="primary-btn"${state.busy||!hasVariants?' disabled':''}>ส่งผ่าน Gmail</button>
      <p data-email-status role="status" data-state="${e(state.phase||'')}" ${state.message?'':'hidden'}>${e(state.message||'')}</p>
      <button type="submit" name="delivery" value="eml" class="outline-btn"${state.busy||!hasVariants?' disabled':''}>${icon('download',16)} ดาวน์โหลดอีเมลพร้อมไฟล์แนบ (.eml)</button>
    </form>
  </section>`;
}

function bottomActions(){return `<div class="bottom-controls"><button class="outline-btn" data-action="prev-step">${icon('back',17)} ย้อนกลับ</button><div class="autosave">${icon('save',15)} บันทึกเฉพาะเบราว์เซอร์นี้ · ไม่ได้แชร์ข้ามเครื่อง</div><button type="button" class="outline-btn backup-job-btn" data-action="backup-current-job">${icon('download',15)} สำรอง Project JSON</button><button class="primary-btn" data-action="next-step">${step<4?'ถัดไป · '+WORKFLOW_NAMES[WORKFLOW_STAGES.indexOf(step)+1]:'กลับไปแก้ไข Artwork'} ${icon('arrow',18)}</button></div>`;}
function editorFooter(){return `<footer class="legal-inline">ระบบ Pilot: ตำแหน่งโลโก้ในภาพเป็นภาพจำลอง ต้องตรวจความถูกต้องของ Product Master, ตัวสินค้า และไฟล์เวกเตอร์ก่อนใช้ผลิตจริง<small class="sc-custom-credit">Create and Develop by Somchai Sompiew - SC Work</small></footer>`;}
function editor(){if(step===3)return logoEditor();return `<div class="editor-page"><main class="workspace">${workflowRibbon()}${step===2?productStrip():''}${step===1?productStep():step===2?`<div class="main-editor-grid">${photoPanel()}${variantsPanel()}</div>`:`<div class="review-stage">${templatePreview()}${proofStep()}</div>`}${bottomActions()}${editorFooter()}</main></div>`;}
function dashboard(){return `<main class="content-page"><div class="page-hero"><div><div class="eyebrow">SCCUSTOM / SALES WORKFLOW</div><h1>งาน Artwork ของฉัน</h1><p>สร้างงาน แก้ไข ทำซ้ำ และสำรองงานด้วย Project JSON หรือ Google Drive</p></div><button class="primary-btn" data-action="new-job">+ สร้าง Artwork ใหม่</button></div>
<div class="stat-grid"><div class="stat-card"><small>Total Jobs</small><strong>${jobs.length}</strong><span>บันทึกในเบราว์เซอร์นี้</span></div><div class="stat-card"><small>Draft</small><strong>${jobs.filter(j=>!j.customerApproved).length}</strong></div><div class="stat-card"><small>Approved</small><strong>${jobs.filter(j=>j.customerApproved).length}</strong><span>Sales-side record</span></div><div class="stat-card"><small>Product Masters</small><strong>${productCatalog().length}</strong><span>${CATALOG_BRANDS.length} แบรนด์ที่รองรับ</span></div></div>
<div class="panel jobs-card"><div class="card-title-row"><h3>Recent Artwork</h3><button class="outline-btn small" data-action="import-job">${icon('upload',15)} Import Project JSON</button></div><input type="file" id="project-import" hidden accept="application/json,.json"/><div class="table-wrap"><table class="jobs-table"><thead><tr><th>JOB NO.</th><th>ลูกค้า / สินค้า</th><th>รหัสแผนก</th><th>ผู้ขอใช้บริการ</th><th>REV</th><th>สถานะ</th><th>แก้ไขล่าสุด</th><th>จัดการ</th></tr></thead><tbody>${jobs.map((j,i)=>`<tr><td><b>${e(j.id)}</b></td><td>${e(j.customer||'ยังไม่ระบุลูกค้า')}<small>${e(j.productSpec?.brand||'Quantum')} / ${e(j.productSpec?.model||'341224')}</small></td><td>${e(j.departmentCode||'—')}</td><td>${e(j.representative||'—')}</td><td>Rev. ${j.revision}</td><td>${pill(j.customerApproved?'Approved':'Draft',j.customerApproved?'success':'warning')}</td><td>${new Date(j.modifiedAt||Date.now()).toLocaleString('th-TH',{dateStyle:'short'})}</td><td class="job-actions"><button data-action="open-job" data-id="${i}">เปิด</button><button data-action="duplicate-job" data-id="${i}">${icon('copy',14)}</button><button data-action="export-job" data-id="${i}">${icon('download',14)}</button><button data-action="delete-job" data-id="${i}" class="danger-text">${icon('trash',14)}</button></td></tr>`).join('')}</tbody></table></div></div>
<section class="panel workspace-save-notice" aria-label="Job storage and backup">
  <div class="save-notice-icon">${icon('save',21)}</div>
  <div><h3>งานที่เห็นอยู่ถูกบันทึกในเบราว์เซอร์เครื่องนี้</h3>
  <p>กลับมาแก้ในเครื่องและเบราว์เซอร์เดิมได้ หากไม่ล้างข้อมูลเว็บไซต์ แต่การเปลี่ยนเครื่องหรือให้คนอื่นเปิดงานเดียวกันจะ<strong>ไม่ซิงก์อัตโนมัติ</strong> — ควร Export Project JSON เก็บสำรองก่อน</p></div>
  <button type="button" class="outline-btn" data-action="backup-current-job">${icon('download',16)} สำรองงานปัจจุบัน</button>
</section>
<div class="panel cloud-card"><div class="card-title-row"><h3>Google Drive ส่วนบุคคล <span>· สำรองงานตามบัญชีที่เชื่อมต่อ</span></h3>${pill(driveConnected()?'Connected':'Not Connected',driveConnected()?'success':'warning')}</div>
<p>Google Drive Sync ใช้ OAuth จาก Google Cloud Project ขององค์กร เปิดใช้ Drive API และกำหนด JavaScript origin ของ GitHub Pages ก่อน (Client ID ไม่ใช่ Secret)</p>
<div class="cloud-actions"><input id="google-client-id" placeholder="xxxxxxxx.apps.googleusercontent.com" value="${e(getClientId())}"/><button data-action="save-client" class="outline-btn">บันทึก Client ID</button><button data-action="drive-connect" class="primary-btn">${driveConnected()?'เชื่อมต่อใหม่':'เชื่อม Google Drive'}</button><button data-action="drive-disconnect" class="outline-btn">ออกจาก Drive</button></div>
<div class="cloud-actions"><button data-action="drive-save" class="outline-btn">☁ Save งานปัจจุบันไป Drive</button><button data-action="drive-list" class="outline-btn">↻ ค้นหาไฟล์งานบน Drive</button></div><div class="drive-list">${cloudJobs.length?cloudJobs.map(f=>`<button class="drive-file" data-action="drive-open" data-file-id="${e(f.id)}">${icon('file',15)} ${e(f.name)} · ${new Date(f.modifiedTime).toLocaleString('th-TH')}</button>`).join(''):'<span class="muted-sm">เชื่อมต่อบัญชีแล้วกดค้นหาเพื่อเรียกงานเดิมข้ามเครื่อง</span>'}</div>
<p class="small-footnote">ไฟล์อยู่ใน Drive ของบัญชีที่ล็อกอิน ไม่ใช่ฐานข้อมูลกลางของทีม การให้เพื่อนร่วมงานแก้ไฟล์เดียวกันต้องมีระบบแชร์สิทธิ์ Versioning และป้องกันการบันทึกทับเพิ่มเติม</p></div></main>`;}
function library(){const catalog=productCatalog();return `<main class="content-page"><div class="page-hero"><div><div class="eyebrow">PRODUCT MASTER / ASSET MANAGEMENT</div><h1>คลังสินค้าและ Product Master</h1><p>8 แบรนด์ · ตั้งชื่อไฟล์อัตโนมัติ · ภาพ WebP · Print Area เป็นหน่วย mm</p></div>${pill('Local Admin — Pilot','warning')}</div>
<div class="brand-chip-grid">${CATALOG_BRANDS.map(b=>`<span>${e(b.name)} <small>${b.code}</small></span>`).join('')}</div>
<div class="library-grid"><section class="panel library-data"><h3>เพิ่ม Product Master</h3><form id="product-admin-form" class="admin-form"><label>Brand${select(CATALOG_BRANDS.map(b=>({value:b.name,label:b.name})),'Quantum','name="brand"')}</label><label>Model / SKU<input name="model" required placeholder="เช่น 341224"/></label><label>ประเภทสินค้า<input name="type" value="ปากกาลูกลื่น"/></label><label>หัวปากกา<input name="nib" value="0.5 mm"/></label><label>ความยาวสินค้า (mm)<input name="length" type="number" min="1" step="0.1" value="140"/></label><label>พื้นที่พิมพ์กว้าง (mm)<input name="width" type="number" min="0.1" step="0.1" value="28.3" required/></label><label>พื้นที่พิมพ์สูง (mm)<input name="height" type="number" min="0.1" step="0.1" value="4.5" required/></label><label class="span-all">เพิ่มรูปสีสินค้า (PNG, JPG, WebP) <input id="product-assets" type="file" accept="image/png,image/jpeg,image/webp" multiple/></label><p class="small-footnote span-all">ใช้ภาพด้านข้าง 2400×800 px PNG Transparent เป็น Master แนะนำ จากนั้นระบบย่อภาพลงเป็น WebP Preview ขนาดไม่เกิน 1600×533 px และตั้งชื่อไฟล์สำหรับจัดเก็บใน Drive</p><button class="primary-btn span-all" type="submit">+ เพิ่มสินค้าในคลัง Local</button></form></section>
<section class="panel library-data"><h3>รายการสินค้า (${catalog.length})</h3><div class="catalog-list">${catalog.map(p=>`<div class="catalog-row"><img src="${e(relFile(p.variants[0]?.photo||'assets/pen-sky.webp'))}" alt=""><div><b>${e(p.brand)} / ${e(p.model)}</b><small>${e(p.id)} · ${p.printWidthMm}×${p.printHeightMm} mm · ${p.variants.length} variant(s)</small></div><button data-action="use-catalog" data-product-id="${e(p.id)}" class="outline-btn small">เลือกทำงาน</button></div>`).join('')}</div><button class="outline-btn" data-action="catalog-export">Export Product Catalog JSON</button><button class="outline-btn" data-action="catalog-import">Import Catalog JSON</button><input id="catalog-import-file" type="file" accept="application/json,.json" hidden/></section></div>
<div class="panel library-data"><h3>มาตรฐานไฟล์สินค้า</h3><p>ตัวอย่าง: <code>qtm_341224_skyblue_side_web_v001.webp</code> · จัดเก็บต้นฉบับตาม Brand / Model / master, web, specs</p><p class="small-footnote">ไฟล์ภาพที่เพิ่มผ่านหน้านี้เก็บอยู่ใน Local Browser สำหรับทดลองเท่านั้น ใช้ Export Catalog JSON สำรอง และอย่าใช้ URL ของ GitHub Pages เป็นช่องทางเก็บรูปที่เป็นความลับ</p></div></main>`;}

function auditTrailPanel(){
  const events=readExportAuditHistory();
  const newest=events.slice(0,8);
  return `<section class="panel audit-history-panel" aria-labelledby="audit-history-title">
    <div class="card-title-row"><div><h3 id="audit-history-title">Export Audit Log</h3>
      <p class="audit-history-caption">บันทึกในเบราว์เซอร์นี้เท่านั้น · ไม่ใช่ Digital Signature หรือหลักฐานที่ป้องกันการแก้ไข</p></div>
      <button type="button" class="outline-btn small" data-action="download-audit-log">${icon('download',16)} Export Log (.json)</button>
    </div>
    ${newest.length?`<div class="audit-list">${newest.map(record=>`<div class="audit-row">
      <div><b>${e(record.jobId)}</b><small>Rev.${e(record.revision)} · ${e(record.format)}</small></div>
      <div><span>${e(record.exportedAtBangkok.replace('T',' ').replace('+07:00',''))} ICT</span><small>${e(record.auditId)}</small></div>
    </div>`).join('')}</div>`:'<p class="muted-sm">ยังไม่มีประวัติการส่งออกจากเบราว์เซอร์นี้</p>'}
    <p class="small-footnote">ไฟล์ผลิต ZIP มี AUDIT-LOG.json พร้อมรายการไฟล์และ CRC32 · PDF/PNG/SVG ฝัง Export ID และ Timestamp</p>
  </section>`;
}
function reports(){const total=jobs.reduce((s,j)=>s+activeVariants(j).reduce((sum,v)=>sum+Number(j.variants[v.id].qty||0),0),0);return `<main class="content-page"><div class="page-hero"><div><div class="eyebrow">WORKFLOW ANALYTICS</div><h1>Artwork Reports</h1><p>สถิติจากงานที่บันทึกในเบราว์เซอร์เครื่องนี้เท่านั้น</p></div></div><div class="stat-grid stat-grid-colored"><div class="stat-card kpi-jobs"><small>งานทั้งหมด</small><strong>${jobs.length}</strong><span>บันทึกในเบราว์เซอร์นี้</span></div><div class="stat-card kpi-draft"><small>งานที่ยังไม่อนุมัติ</small><strong>${jobs.filter(j=>!j.customerApproved).length}</strong><span>Draft / ต้องดำเนินการต่อ</span></div><div class="stat-card kpi-approved"><small>บันทึกว่าอนุมัติแล้ว</small><strong>${jobs.filter(j=>j.customerApproved).length}</strong><span>สถานะจาก Sales เท่านั้น</span></div><div class="stat-card kpi-quantity"><small>จำนวนชิ้นโดยประมาณ</small><strong>${total.toLocaleString('en-US')}</strong><span>ไม่ใช่ยอดผลิตที่ยืนยัน</span></div></div><section class="panel report-panel"><h3>Approval Status</h3><div class="report-bars"><div class="bar-track"><div class="bar-fill" style="width:${jobs.length?100*jobs.filter(j=>j.customerApproved).length/jobs.length:0}%"></div></div><p>อนุมัติ ${jobs.filter(j=>j.customerApproved).length} จาก ${jobs.length} งาน (${Math.round(jobs.length?100*jobs.filter(j=>j.customerApproved).length/jobs.length:0)}%)</p></div><div class="editor-warn">${icon('info',17)} รายงานนี้ไม่เชื่อมต่อระบบ CRM, ฐานข้อมูล หรือข้อมูลพนักงานอื่น และไม่ใช่ยอดสั่งผลิตที่ยืนยันแล้ว</div></section>${auditTrailPanel()}</main>`;}
function help(){return `<main class="content-page"><div class="page-hero"><div><div class="eyebrow">USER GUIDE / SAFE PRODUCTION</div><h1>คู่มือและข้อกำหนดการใช้งาน</h1><p>สิ่งที่ Sales ต้องตรวจสอบทุกครั้งก่อนส่ง Artwork ให้ลูกค้าหรือโรงงาน</p></div></div><div class="panel help-panel"><h3>Artwork & Printing Notes</h3>${NOTICES.map((t,i)=>`<div class="help-row"><span>${i+1}</span><p>${e(t)}</p></div>`).join('')}<h3>Workflow ที่แนะนำ</h3><p>เลือกสินค้า → เลือกสีด้าม → ตั้งค่า 1–3 สีสกรีน → อัปโหลดโลโก้ SVG → Auto Fit / ปรับตำแหน่ง → Customer Proof → อนุมัติ Revision → Export SVG/Separation ZIP → ให้ Prepress ตรวจงาน</p><h3>ข้อจำกัดของ Pilot นี้</h3><p>ไม่มี Login, Cloud Database, การแชร์งานข้ามเครื่อง, การเชื่อมต่อ ERP, ลายเซ็นดิจิทัล หรือ Preflight ระดับโรงงาน การบันทึก Draft อยู่ใน LocalStorage ของเครื่องและเบราว์เซอร์ที่เปิดใช้งานเท่านั้น</p><p>ไฟล์ SVG จากระบบเป็นเวกเตอร์จริงหน่วยมิลลิเมตรสำหรับงานที่อัปโหลดเป็น SVG Path และผ่านเงื่อนไขในระบบ แต่การอ้างอิงชื่อ Spot Colour ยังคงอยู่ใน Manifest/สเปก ไม่ใช่ Spot Separation ใน PDF แบบ Native; โรงงานต้องตรวจและกำหนด Spot Colours ใหม่ก่อนผลิต</p><p>การสร้าง PDF ใช้คำสั่ง Print / Save as PDF ของเบราว์เซอร์ ตั้ง Scale = 100%, ปิด Fit to Page และตรวจวัดขนาดบนไฟล์ที่ได้</p><button class="outline-btn" data-action="go-view" data-view="editor">${icon('back',16)} กลับไป Artwork Studio</button></div></main>`;}
function draftText(t){
  const txt=printableText(t),rows=printableRows(t);
  const em=Math.max(0,Math.min(.35,Number(t?.trackingEm)||0));
  const segmenter=new Intl.Segmenter(undefined,{granularity:'grapheme'});
  const draft={sourceType:'text',name:'ข้อความยังไม่แปลงเป็นเส้น',text:txt,vector:false,aspect:1,palette:['#000000'],markup:null,notes:[]};
  if(!rows.length)return draft;
  const geometry=sizeTextRows(rows.map(({text,size})=>({
    width:Math.max(1,[...segmenter.segment(text)].length*(.72+em)),height:1,scale:size/100,
  })),.16);
  const {width,height,widthScale,heightScale}=geometry;
  return {...draft,aspect:width/height,widthScale,heightScale,
    lineHeights:geometry.rows.map(row=>row.height/height),lineBaselines:geometry.rows.map(row=>(row.y+row.height*.72)/height)};
}
function updateText(j,field,value){
  const customFont=j.textArtwork?.customFont??Boolean(j.textArtwork?.fontFileName);
  j.textArtwork={...(j.textArtwork||{}),[field]:value,status:'not-generated',fontFileName:'',
    customFont:!['family','weight'].includes(field)&&customFont};
  j.logo=draftText(j.textArtwork);j.savedTextOutline=null;
  changed(true);
  const pending=outlineStates.get(j);
  clearTimeout(pending?.timer);
  outlineStates.delete(j);
  if(printableText(j.textArtwork).trim()&&(!j.textArtwork.customFont||uploadedFonts.has(j))){
    const spec=j.textArtwork;
    outlineStates.set(j,{spec,label:'กำลังเตรียมฟอนต์…',timer:setTimeout(()=>void applyArtworkFont(j,spec),300)});
  }
}
function textOutlineStatus(j){
  const spec=j.textArtwork;
  if(!printableText(spec).trim())return 'พิมพ์ข้อความเพื่อดูตัวอย่างบนด้าม';
  if(j.logo.vector)return 'ใช้ฟอนต์ '+(spec.fontFileName||j.logo.fontFamily||spec.family);
  return outlineStates.get(j)?.label||(spec.customFont?'เลือกไฟล์ฟอนต์เดิมเพื่ออัปเดตข้อความ':'ตัวอย่างข้อความ');
}
async function applyArtworkFont(j,spec,catalog=false){
  const isCurrent=()=>job()===j&&j.textArtwork===spec&&artworkMode(j)!=='logo';
  if(!isCurrent()||(j.logo.vector&&!spec.customFont))return;
  clearTimeout(outlineStates.get(j)?.timer);
  const attempt={label:'กำลังเตรียมฟอนต์…'};
  outlineStates.set(j,attempt);
  updateLive();
  try{
    const text=printableText(spec),lineSizes=printableRows(spec).map(row=>row.size);
    const file=!catalog&&spec.customFont?uploadedFonts.get(j):null;
    const result=file?await convertTextToOutlines(file,text,spec.trackingEm||0,lineSizes):
      await outlineCatalogText({...spec,text,lineSizes});
    if(!isCurrent()||outlineStates.get(j)!==attempt)return;
    j.logo=result;j.textArtwork={...spec,customFont:Boolean(file),fontFileName:result.fontFileName,status:'outlined'};
    normalizePlacement(j);changed(true);outlineStates.delete(j);
    if(view==='editor'){
      if(step!==3||artworkPreviewOpen)render();else updateLive();
    }
  }catch(error){
    if(!isCurrent()||outlineStates.get(j)!==attempt)return;
    outlineStates.set(j,{label:error.message||'โหลดฟอนต์ไม่ได้ กรุณาลองใหม่',retry:true});
    updateLive();
  }
}
function normalizePlacement(j){
  const p=position(j);
  j.offsetX=p.offsetX;j.offsetY=p.offsetY;
  if(p.parts.length===2)j.gapMm=p.gap;
}
function cleanArtworkAsset(asset){
  if(!asset)return null;
  if(asset.sourceType==='svg'||(asset.sourceType==='text'&&asset.vector)){
    const vb=String(asset.viewBox||'');
    if(!/^[0-9eE., +\-]+$/.test(vb))throw Error('SVG viewBox ไม่ถูกต้อง');
    const verified=parseSafeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${asset.markup||''}</svg>`);
    return {...asset,data:null,markup:verified.markup,viewBox:verified.viewBox,palette:verified.palette,aspect:verified.aspect,vector:true};
  }
  if(asset.sourceType==='raster'){
    if(!/^data:image\/(png|jpeg|webp);base64,/i.test(String(asset.data||'')))throw Error('Raster data ไม่ถูกต้อง');
    return {...asset,vector:false,markup:null};
  }
  if(asset.sourceType==='text')return {...asset,vector:false,markup:null,data:null};
  return newJob().logo;
}
function validateImportedJob(obj,retainId=false){
  if(!obj?.variants||!obj?.logo||typeof obj.id!=='string')throw Error('Project JSON ไม่ถูกต้อง');
  const copy=structuredClone(obj);
  // Keep legacy project data scoped to the matching product.
  if(copy.sidePhotos?.productId!==copy.productId)delete copy.sidePhotos;
  copy.logo=cleanArtworkAsset(copy.logo);
  copy.savedLogo=cleanArtworkAsset(copy.savedLogo);
  copy.savedTextOutline=cleanArtworkAsset(copy.savedTextOutline);
  if(copy.productSpec){const p=copy.productSpec;if(!p.variants?.length||!Number.isFinite(+p.printWidthMm)||!Number.isFinite(+p.printHeightMm)||+p.printWidthMm<=0||+p.printHeightMm<=0)throw Error('Product Spec ไม่ถูกต้อง');}
  return {...newJob(),...copy,id:retainId?copy.id:newJob().id,status:retainId?copy.status:'Draft',customerApproved:retainId?copy.customerApproved:false,approvedAt:retainId?copy.approvedAt:null,ackNotes:retainId?copy.ackNotes:false};
}
async function resizeProductImage(file){
  if(file.size>5_000_000||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('ภาพต้องเป็น PNG/JPEG/WebP และไม่เกิน 5MB');
  const source=URL.createObjectURL(file);
  const img=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('เปิดรูปไม่สำเร็จ'));i.src=source;});
  URL.revokeObjectURL(source);
  const ratio=3,targetW=1600,targetH=533;
  const cvs=document.createElement('canvas');cvs.width=targetW;cvs.height=targetH;
  const ctx=cvs.getContext('2d');
  // Preserve transparent background and fit the product without distortion.
  const scale=Math.min(targetW/img.naturalWidth,targetH/img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;
  ctx.drawImage(img,(targetW-w)/2,(targetH-h)/2,w,h);
  return {data:cvs.toDataURL('image/webp',.82),sourceWidth:img.naturalWidth,sourceHeight:img.naturalHeight};
}
app.addEventListener('submit',async ev=>{
  if(ev.target.matches?.('[data-artwork-email]')){
    ev.preventDefault();
    await submitArtworkEmail(ev.target,ev.submitter?.value);
    return;
  }
  if(ev.target.id!=='product-admin-form')return;ev.preventDefault();
  const form=ev.target,info=Object.fromEntries(new FormData(form)),fileList=[...(form.querySelector('#product-assets')?.files||[])];
  try{
    if(!fileList.length)throw Error('กรุณาแนบภาพสินค้าอย่างน้อย 1 สี');
    if(fileList.length>12)throw Error('Pilot รับรูปไม่เกิน 12 ไฟล์ต่อรุ่น');
    const brand=CATALOG_BRANDS.find(b=>b.name===info.brand),code=String(info.model||'').trim().replace(/[^a-zA-Z0-9_-]/g,'-');
    if(!brand||!code)throw Error('กรุณากำหนด Brand และ Model');
    const id=brand.code+'-'+code;
    if(productCatalog().some(p=>p.id===id))throw Error('มี Product ID นี้แล้ว');
    const variants=[];
    for(let i=0;i<fileList.length;i++){
      const f=fileList[i],variant=f.name.replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9_-]/g,'-').toLowerCase()||'color-'+(i+1);
      const image=await resizeProductImage(f);
      variants.push({id:variant+'-'+(i+1),name:variant,en:variant,swatch:['#37c5d9','#ed9fb8','#f1d551','#71c59d','#9d8cd2','#334155'][i%6],photo:image.data,fileName:proposedFilename(brand.code,code,variant),sourceImageSize:[image.sourceWidth,image.sourceHeight]});
    }
    const p={id,brand:brand.name,model:code,type:info.type||'ปากกา',nib:info.nib||'-',name:brand.name+' '+code,printProcess:'Silkscreen',lengthMm:+info.length,printWidthMm:+info.width,printHeightMm:+info.height,variants,verified:false,specVersion:1};
    saveProductMaster(p);render();notify('เพิ่ม '+brand.name+' / '+code+' ลง Product Master แล้ว (ยังไม่ยืนยันสเปกโรงงาน)');
  }catch(err){notify(err.message||'เพิ่มสินค้าไม่ได้',true);}
});
function rememberEmailForm(form,j){
  const data=new FormData(form);
  const state=mailDrafts.get(j)||{};
  Object.assign(state,{name:String(data.get('recipientName')||''),to:String(data.get('to')||''),
    formats:data.getAll('format'),open:true});
  mailDrafts.set(j,state);
  return state;
}
function refreshEmailStatus(j,state){
  if(job()!==j)return;
  const form=document.querySelector('[data-artwork-email]');
  if(!form)return;
  const status=form.querySelector('[data-email-status]');
  status.dataset.state=state.phase;
  status.textContent=state.message;
  status.hidden=false;
  for(const button of form.querySelectorAll('[type="submit"]')){
    button.disabled=state.busy||!activeVariants(j).length;
  }
}
async function submitArtworkEmail(form,delivery){
  const j=job(),state=rememberEmailForm(form,j);
  if(state.busy)return;
  const draft=delivery==='eml';
  const to=state.to.trim(),name=state.name.trim(),formats=state.formats;
  const stamp=j.modifiedAt,id=PRODUCT.id;
  const assertCurrent=()=>{
    if(job()!==j||j.modifiedAt!==stamp||PRODUCT.id!==id)throw Error('แบบเปลี่ยนระหว่างเตรียมไฟล์ กรุณาตรวจแบบแล้วส่งใหม่');
  };
  try{
    if(!name||!isArtworkEmail(to))throw Error('กรุณาตรวจชื่อและอีเมลผู้รับ');
    if(!formats.length)throw Error('เลือกไฟล์แนบอย่างน้อย 1 ประเภท');
    if(!activeVariants(j).length)throw Error('เลือกสีด้ามอย่างน้อย 1 สี');
    if(formats.includes('svg')&&!canExportProduction(j))throw Error('SVG 1:1 ยังไม่ผ่านการตรวจไฟล์ผลิต');
    state.busy=true;state.phase='busy';
    state.message=draft?'กำลังสร้างอีเมลพร้อมไฟล์แนบ…':'กรุณาเลือกบัญชี Gmail ผู้ส่ง';
    refreshEmailStatus(j,state);
    const token=draft?null:await authorizeArtworkEmail(PROFILE_GOOGLE_CLIENT_ID||getClientId(),googleProfile()?.email);
    assertCurrent();
    if(!draft){state.message='กำลังสร้างไฟล์แนบและส่งอีเมล…';refreshEmailStatus(j,state);}
    const files=[];
    for(const format of formats){
      files.push(format==='svg'?createProductionSvgFile(j):await createDraftFile(j,format));
      assertCurrent();
    }
    const jobCode=String(j.id).replace(/[^A-Za-z0-9._-]/g,'-').slice(0,75);
    const message=await artworkEmailMessage({
      to,subject:'SCCUSTOM Artwork - '+jobCode,
      body:`เรียน ${name}\n\nขอส่งอาร์ตเวิร์ค ${PRODUCT.name}\nงาน ${j.id} · Rev. ${j.revision}\nกรุณาตรวจแบบจากไฟล์แนบ\n\nขอบคุณครับ`,files,draft,
    });
    assertCurrent();
    if(draft)downloadBlob(new Blob([message],{type:'message/rfc822'}),jobCode+'-artwork.eml');
    else await sendArtworkEmail(token,message);
    files.forEach(file=>recordExportAudit(file.audit));
    state.phase='success';
    state.message=draft?'ดาวน์โหลดไฟล์ .eml พร้อมไฟล์แนบแล้ว':'ส่งอีเมลพร้อมไฟล์แนบแล้ว · '+to;
  }catch(error){
    state.phase='error';state.message=error.message||'ส่งอีเมลไม่สำเร็จ';
  }finally{
    state.busy=false;refreshEmailStatus(j,state);
  }
}
function logoDropOverlay(){
  return `<div class="logo-drop-overlay" data-logo-drop-overlay aria-hidden="true"><div class="logo-drop-orbit"><span></span><span></span><span class="logo-drop-mark">${icon('upload',48)}</span></div><strong>วางไฟล์โลโก้ได้เลย</strong><p>SVG · PNG · JPG · WebP</p></div>`;
}
function render(){
  logoDragDepth=0;
  applyVisualTheme();
  document.querySelectorAll('[data-studio-disclosure]').forEach(panel=>{
    if(panel.open)studioPanels.add(panel.dataset.studioDisclosure);
    else studioPanels.delete(panel.dataset.studioDisclosure);
  });
  document.documentElement?.classList?.toggle?.('artwork-preview-open',artworkPreviewOpen&&view==='editor');
  app.innerHTML=`${header()}${view==='editor'?editor():view==='dashboard'?dashboard():view==='library'?library():view==='converter'?converterPage():view==='reports'?reports():view==='profile'?accountPage():help()}${artworkPreviewOpen&&view==='editor'?artworkPreviewDialog():''}<div id="toast" role="status" aria-live="polite" class="toast"></div>${languageDialogOpen?languageDialog():''}${view==='editor'&&step===3&&artworkMode(job())!=='text'?logoDropOverlay():''}`;
  applyUiLanguage(app);
  if(view==='editor'&&step===3)updateLineMeasurements();
  if(view==='converter')bindConverter(app.querySelector?.('[data-file-converter]'));
  const currentJob=job();
  const previews=[...app.querySelectorAll?.('[data-sheet-preview]')||[]];
  if(view==='editor'&&currentJob.stickerHandling==='remove'){
    const product={id:PRODUCT.id,variants:PRODUCT.variants.slice()};
    void prepareStickerPhotos(currentJob,product).then(()=>{
      refreshStickerPhotos(currentJob);
      return paintSheetPreviews(currentJob,previews);
    });
  }else{
    void paintSheetPreviews(currentJob,previews);
  }
  if(languageDialogOpen){
    for(const child of app.children||[]){if(!child.matches('[data-language-overlay]'))child.inert=true;}
  } else if(artworkPreviewOpen&&view==='editor'){
    for(const child of app.children||[]){if(!child.matches('[data-artwork-preview-overlay]'))child.inert=true;}
  }
}
function copyProject(j){
  const audit=createExportAudit(j,'project-json');
  downloadText(JSON.stringify({app:'SCCUSTOM',version:1,exportAudit:audit,project:j},null,2),
    (j.id||'project')+'.json','application/json');
  recordExportAudit(audit);
}
function nextJob(){jobs.unshift(newJob());jobIndex=0;activateJobProduct(job());pendingBrand='';step=1;view='editor';persist();render();}
function afterCritical(){changed(true);render();}
function goToStage(next,advance=false){
  const previous=step,j=job();
  const moved=step!==next;
  let celebrate=false;
  if(advance&&WORKFLOW_STAGES.indexOf(next)===WORKFLOW_STAGES.indexOf(previous)+1){
    const parts=previous===3?position(j).parts:[];
    const complete=previous===1?Boolean(PRODUCT.id):previous===2?activeVariants(j).length>0:
      parts.length===(artworkMode(j)==='both'?2:1)&&parts.every(part=>part.asset.sourceType!=='demo');
    if(complete){
      const done=completedSteps.get(j)||new Set();
      celebrate=!done.has(previous);
      done.add(previous);completedSteps.set(j,done);
    }
  }
  artworkPreviewOpen=false;step=next;render();
  if(moved)window.scrollTo?.({top:0,behavior:'instant'});
  const selectors={2:'#variants-heading',3:'#studio-heading',4:'#review-heading'};
  document.querySelector(selectors[step]||'[aria-current="step"]')?.focus({preventScroll:true});
  if(celebrate){
    document.querySelector(`.workflow-tab[data-step="${previous}"]`)?.classList.add('just-completed');
  }else if(moved&&window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches){
    document.querySelector('.workflow-tab.is-next .workflow-index')?.animate?.(
      [{opacity:.55},{opacity:1}],{duration:180,easing:'ease-out'}
    );
  }
}
app.addEventListener('click',async ev=>{
  const btn=ev.target.closest('[data-action]');if(!btn)return;
  ev.preventDefault();const action=btn.dataset.action,j=job();
  try{
    if(action==='open-preview'){artworkPreviewOpen=true;languageDialogOpen=false;render();document.querySelector('.artwork-preview-close')?.focus();return;}
    if(action==='open-artwork-email'){
      const panel=document.querySelector('#artwork-email-panel');
      if(!panel)return;
      const state=mailDrafts.get(j)||{};
      state.open=true;mailDrafts.set(j,state);
      panel.hidden=false;btn.setAttribute('aria-expanded','true');
      panel.scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches?'smooth':'instant'});
      panel.querySelector('h4')?.focus({preventScroll:true});
      return;
    }
    if(action==='close-preview'){artworkPreviewOpen=false;render();document.querySelector('[data-action="open-preview"]')?.focus();return;}
    if(action==='toggle-theme'){toggleVisualTheme();render();return;}
    if(action==='backup-current-job'){copyProject(j);notify('ดาวน์โหลดไฟล์ JSON สำรองสำหรับเปิดงานต่อในเครื่องอื่นแล้ว');return;}
    if(action==='language-open'){languageDialogOpen=true;render();document.querySelector('.language-close')?.focus();return;}
    if(action==='language-close'){languageDialogOpen=false;render();document.querySelector('[data-action="language-open"]')?.focus();return;}
    if(action==='language-select'){if(!changeLanguage(btn.dataset.code))return;languageDialogOpen=false;render();document.querySelector('[data-action="language-open"]')?.focus();return;}
    if(action==='profile-save-client'){setClientId(document.querySelector('#profile-client-id')?.value);render();notify('บันทึก Google OAuth Client ID แล้ว');return;}
    if(action==='profile-sign-in'){
      btn.disabled=true;
      try{await signInProfile(PROFILE_GOOGLE_CLIENT_ID||getClientId());verifiedHubRole='';roleCheckEpoch++;}finally{btn.disabled=false;}
      render();notify('เข้าสู่โปรไฟล์ Google แล้ว');return;
    }
    if(action==='profile-sign-out'){roleCheckEpoch++;verifiedHubRole='';signOutProfile();render();notify('ออกจากโปรไฟล์แล้ว');return;}
    if(action==='admin-portal'){window.location.assign('./admin.html');return;}
    if(action==='go-view'){artworkPreviewOpen=false;view=btn.dataset.view;render();if(view==='profile')void verifyHubRole();return;}
    if(action==='goto-step'){
      goToStage(Number(btn.dataset.step));
      return;
    }
    if(action==='prev-step'){goToStage(WORKFLOW_STAGES[Math.max(0,WORKFLOW_STAGES.indexOf(step)-1)]);return;}
    if(action==='next-step'){goToStage(step===4?3:WORKFLOW_STAGES[WORKFLOW_STAGES.indexOf(step)+1],true);return;}
    if(action==='save'){
      const ok=persist();refreshStudioSave();
      if(!ok)return;
      if(!trackerEndpoint(TEAM_TRACKER_ENDPOINT)){notify('บันทึกร่างในเบราว์เซอร์แล้ว');return;}
      if(!trackerRecord(j,PRODUCT)){notify('บันทึกในเครื่องแล้ว · ระบุ Representative และรุ่นสินค้าก่อนบันทึกเข้าทะเบียนทีม');return;}
      btn.disabled=true;
      notify('บันทึกในเครื่องแล้ว · กำลังส่งทะเบียนทีม');
      try{
        const recorded=await submitTrackerDraft(j,PRODUCT,TEAM_TRACKER_ENDPOINT);
        notify(recorded?'บันทึกในเครื่องและทะเบียนทีมแล้ว':'บันทึกในเครื่องแล้ว แต่ยังยืนยันทะเบียนทีมไม่ได้ กดบันทึกอีกครั้งเพื่อลองใหม่',!recorded);
      }catch{notify('บันทึกในเครื่องแล้ว แต่ยังยืนยันทะเบียนทีมไม่ได้ กดบันทึกอีกครั้งเพื่อลองใหม่',true);}
      finally{btn.disabled=false;}
      return;
    }
    if(action==='studio-view'){
      if(!['product','area','physical'].includes(btn.dataset.value)||studioMode===btn.dataset.value)return;
      studioMode=btn.dataset.value;render();
      document.querySelector('[data-action="studio-view"][aria-pressed="true"]')?.focus({preventScroll:true});return;
    }
    if(action==='scale-adjust'&&studioMode==='physical'){
      checkScale();screenRate=calibratePxPerMm(screenRate,document.querySelector('[data-scale-measured]')?.value);scaleAdjusted=true;scaleConfirmed=false;render();return;
    }
    if(action==='scale-confirm'&&studioMode==='physical'){checkScale();scaleConfirmed=true;render();return;}
    if(action==='scale-reset'&&studioMode==='physical'){resetScale();render();return;}
    if(action==='studio-variant'){
      if(!activeVariants(j).some(v=>v.id===btn.dataset.variant)||j.selectedVariant===btn.dataset.variant)return;
      j.selectedVariant=btn.dataset.variant;changed(false);render();
      document.querySelector('[data-action="studio-variant"][aria-pressed="true"]')?.focus({preventScroll:true});return;
    }
    if(action==='studio-next'){goToStage(2,true);return;}
    if(action==='studio-resolve'){
      const target=btn.dataset.target;
      if(target==='variants'){step=2;render();document.querySelector('#variants-heading')?.focus();return;}
      if(!['studio-content','studio-profile','studio-design-review'].includes(target))return;
      const node=document.getElementById(target);
      if(node?.tagName==='DETAILS'){node.open=true;node.querySelector('summary')?.focus();}else node?.focus();
      node?.scrollIntoView({block:'center'});return;
    }
    if(action==='new-job'){nextJob();return;}
    if(action==='trigger-logo'){if(!logoUploadPending)document.querySelector('#logo-file')?.click();return;}
    if(action==='import-job'){document.querySelector('#project-import')?.click();return;}
    if(action==='open-job'){jobIndex=Number(btn.dataset.id);activateJobProduct(job());pendingBrand='';step=2;view='editor';persist();render();return;}
    if(action==='duplicate-job'){const source=jobs[Number(btn.dataset.id)];const cloned=structuredClone(source);cloned.id=newJob().id;cloned.createdAt=new Date().toISOString();cloned.modifiedAt=cloned.createdAt;cloned.status='Draft';cloned.customerApproved=false;cloned.approvedAt=null;cloned.ackNotes=false;cloned.revision=1;jobs.unshift(cloned);jobIndex=0;activateJobProduct(job());persist();view='editor';step=1;render();notify('สร้างสำเนา Artwork แล้ว');return;}
    if(action==='delete-job'){if(jobs.length===1){notify('ต้องมีงานอย่างน้อย 1 งาน',true);return;}if(confirm('ลบงานนี้ออกจากเบราว์เซอร์หรือไม่?')){jobs.splice(Number(btn.dataset.id),1);jobIndex=0;activateJobProduct(job());persist();render();}return;}
    if(action==='export-job'){copyProject(jobs[Number(btn.dataset.id)]);return;}
    if(action==='artwork-mode'){
      const current=artworkMode(j),next=btn.dataset.value;
      if(current===next||!['logo','text','both'].includes(next))return;
      if(next==='logo'){
        j.savedTextOutline=j.logo.vector?j.logo:null;
        j.logo=j.savedLogo||newJob().logo;
      }else if(current==='logo'){
        j.savedLogo=j.logo;
        j.logo=j.savedTextOutline||draftText(j.textArtwork);
      }
      j.layoutMode=next;normalizePlacement(j);afterCritical();
      document.querySelector('[data-action="artwork-mode"][aria-pressed="true"]')?.focus({preventScroll:true});return;
    }
    if(action==='download-design-review'){
      j.designReview={...j.designReview,status:'pending',requestedAt:new Date().toISOString()};
      changed(false);exportDesignReview(j);render();notify('ดาวน์โหลด ZIP แล้ว กรุณาส่งไฟล์ให้ทีม Design');return;
    }
    if(action==='record-design-response'){
      if(j.designReview?.status!=='pending')return;
      j.designReview={...j.designReview,status:'recorded',recordedAt:new Date().toISOString()};
      changed(false);render();notify('บันทึกว่าได้รับผลตรวจแล้ว');return;
    }
    if(action==='outline-font'){if(!printableText(j.textArtwork).trim())throw Error('กรุณาพิมพ์ข้อความก่อน');document.querySelector('#outline-font-file')?.click();return;}
    if(action==='apply-catalog-font'){
      if(!printableText(j.textArtwork).trim())throw Error('กรุณาพิมพ์ข้อความก่อน');
      await applyArtworkFont(j,j.textArtwork,true);return;
    }
    if(action==='use-catalog'){const p=productCatalog().find(x=>x.id===btn.dataset.productId);if(!p)throw Error('ไม่พบรุ่นนี้');applyProductToJob(j,p);pendingBrand='';step=1;view='editor';changed(false);render();return;}
    if(action==='download-audit-log'){
      downloadText(JSON.stringify({schema:'sccustom.export.history.v1',generatedAtUtc:new Date().toISOString(),events:readExportAuditHistory()},null,2),
        'SCCUSTOM-AUDIT-LOG-'+new Date().toISOString().slice(0,10)+'.json','application/json');
      notify('ดาวน์โหลด Export Audit Log จากเบราว์เซอร์นี้แล้ว');return;
    }
    if(action==='catalog-export'){
      const audit=createExportAudit({id:'PRODUCT-CATALOG',revision:0},'catalog-json');
      downloadText(JSON.stringify({app:'SCCUSTOM-CATALOG',version:2,exportAudit:audit,products:productCatalog().slice(1)},null,2),
        'SCCUSTOM-Product-Catalog.json','application/json');
      recordExportAudit(audit);return;
    }
    if(action==='catalog-import'){document.querySelector('#catalog-import-file')?.click();return;}
    if(action==='save-client'){setClientId(document.querySelector('#google-client-id')?.value);render();notify('บันทึก Google OAuth Client ID แล้ว');return;}
    if(action==='drive-connect'){await connectDrive();render();notify('เชื่อม Google Drive สำเร็จ');return;}
    if(action==='drive-disconnect'){disconnectDrive();cloudJobs=[];render();return;}
    if(action==='drive-save'){const result=await saveJobToDrive(j);notify('บันทึกงานใน Google Drive แล้ว: '+result.id);return;}
    if(action==='drive-list'){cloudJobs=await listDriveJobs();render();notify('พบ '+cloudJobs.length+' งานบน Google Drive');return;}
    if(action==='drive-open'){const res=await fetchDriveJob(btn.dataset.fileId);const imported=validateImportedJob(res.project,true);const idx=jobs.findIndex(x=>x.id===imported.id);if(idx>=0)jobs[idx]=imported;else jobs.unshift(imported);jobIndex=idx>=0?idx:0;activateJobProduct(job());view='editor';step=2;persist();render();notify('เปิดงานจาก Google Drive แล้ว');return;}
    if(action==='preview-mode'){previewMode=btn.dataset.value;render();return;}
    if(action==='zoom-minus'){zoom=Math.max(50,zoom-25);render();return;}
    if(action==='zoom-plus'){zoom=Math.min(200,zoom+25);render();return;}
    if(action==='focus-variant'){j.selectedVariant=btn.dataset.variant;changed(false);render();return;}
    if(action==='ink-count'){const n=Number(btn.dataset.count);if([1,2,3].includes(n)&&n!==j.inkCount){j.inkCount=n;afterCritical();}return;}
    if(action==='save-pantone'){
      const wrap=btn.closest('.custom-ink'),i=Number(btn.dataset.index),v=btn.dataset.variant;
      const id=customPantoneId(wrap?.querySelector('[data-pantone-code]')?.value,wrap?.querySelector('[data-pantone-hex]')?.value.trim());
      if(!id){notify('ระบุรหัส Pantone ให้ครบ เช่น 186 C หรือ 186 U และใช้ HEX 6 หลักถ้าต้องการสีบนจอ',true);return;}
      if(![0,1,2].includes(i)||(v&&!j.variants[v]))return;
      const list=v?j.variants[v].inks:j.sharedInks;list[i]=id;afterCritical();
      notify('บันทึกรหัส '+ink(id).name+' แล้ว');return;
    }
    if(action==='edit-variant'){j.editingVariant=j.editingVariant===btn.dataset.variant?null:btn.dataset.variant;render();return;}
    if(action==='reset-position'){j.offsetX=0;j.offsetY=0;afterCritical();return;}
    if(action==='draft-export'){
      if(btn.disabled||draftExportBusy||!['pdf','png'].includes(btn.dataset.format))return;
      const format=btn.dataset.format.toUpperCase();
      draftExportBusy=true;
      draftExportStates.set(j,{phase:'busy',format});refreshDraftExport();
      try{
        await downloadDraftProof(j,btn.dataset.format);
        draftExportStates.set(j,{phase:'success',format});
      }catch(err){
        draftExportStates.set(j,{phase:'error',format,error:err.message||'กรุณาตรวจรูปสินค้าและแบบ'});
      }finally{draftExportBusy=false;refreshDraftExport();}
      return;
    }
    if(action==='proof'){openPdfPrint(j,'proof');return;}
    if(action==='prod-pdf'){openPdfPrint(j,'production');return;}
    if(action==='prod-svg'||action==='prod-zip'){
      if(!canExportProduction(j)){step=4;render();notify('ยังไม่ผ่านเงื่อนไข Production Export กรุณาตรวจสอบรายการด้านบน',true);return;}
      if(action==='prod-svg')exportSvg(j);else exportProductionZip(j);
      notify('ดาวน์โหลดไฟล์สำหรับ Prepress Review แล้ว (ยังต้องตรวจโรงงาน)');return;
    }
  }catch(err){console.error(err);notify(err.message||'ไม่สามารถทำรายการได้',true);}
});
app.addEventListener('input',ev=>{
  const t=ev.target,j=job();
  const emailForm=t.closest?.('[data-artwork-email]');
  if(emailForm){rememberEmailForm(emailForm,j);return;}
  if(t.matches('[data-field]')){j[t.dataset.field]=t.value;changed(false);return;}
  if(t.matches('[data-text-value]')){
    const rows=textRows(j.textArtwork);
    rows[Number(t.dataset?.textValue||1)-1]=t.value;
    updateText(j,'text',rows.join('\n'));updateLive();return;
  }
  if(t.matches('[data-review-note]')){j.designReview={...j.designReview,note:t.value.slice(0,500)};changed(false);return;}
  if(t.matches('[data-range-fit]')){
    j.fit=Number(t.value);normalizePlacement(j);changed(true);
    const label=document.querySelector('[data-fit-value]');if(label)label.textContent=j.fit+'%';
    updateLive();return;
  }
});
function logoDropAllowed(){return view==='editor'&&step===3&&artworkMode(job())!=='text'&&!artworkPreviewOpen&&!languageDialogOpen;}
function hasFileDrag(ev){return Array.from(ev.dataTransfer?.types||[]).includes('Files');}
function showLogoDrop(active){
  document.querySelector('[data-logo-drop-overlay]')?.classList.toggle('is-active',active);
  document.querySelector('[data-logo-drop]')?.classList.toggle('is-drag-over',active);
}
function clearLogoDrop(){logoDragDepth=0;showLogoDrop(false);}
async function uploadLogoFile(file){
  if(!file||logoUploadPending||!logoDropAllowed())return;
  const j=job(),mode=artworkMode(j);
  if(file.size>2_500_000){notify('ไฟล์ต้องมีขนาดไม่เกิน 2.5 MB',true);return;}
  logoUploadPending=true;clearLogoDrop();render();
  let message='',bad=false;
  try{
    const logo=await processLogo(file);
    if(job()!==j||artworkMode(j)!==mode)return;
    if(mode==='both')j.savedLogo=logo;else if(mode==='logo')j.logo=logo;else return;
    normalizePlacement(j);changed(true);message='อัปโหลดโลโก้แล้ว: '+file.name;
  }catch(err){message=err.message||'อ่านไฟล์ไม่สำเร็จ';bad=true;}
  finally{logoUploadPending=false;render();if(message)notify(message,bad);}
}
app.addEventListener('dragenter',ev=>{
  if(!hasFileDrag(ev)||!logoDropAllowed())return;
  ev.preventDefault();logoDragDepth++;if(!logoUploadPending)showLogoDrop(true);
});
app.addEventListener('dragover',ev=>{
  if(!hasFileDrag(ev)||!logoDropAllowed())return;
  ev.preventDefault();if(ev.dataTransfer)ev.dataTransfer.dropEffect=logoUploadPending?'none':'copy';
  if(!logoUploadPending)showLogoDrop(true);
});
app.addEventListener('dragleave',ev=>{
  if(!hasFileDrag(ev))return;
  logoDragDepth=Math.max(0,logoDragDepth-1);
  if(!logoDragDepth||(!ev.relatedTarget&&(ev.clientX<=0||ev.clientY<=0||ev.clientX>=window.innerWidth||ev.clientY>=window.innerHeight)))clearLogoDrop();
});
app.addEventListener('drop',async ev=>{
  if(!hasFileDrag(ev)||!logoDropAllowed())return;
  ev.preventDefault();clearLogoDrop();
  const files=Array.from(ev.dataTransfer?.files||[]);
  if(files.length!==1){if(files.length>1)notify('เลือกโลโก้ครั้งละ 1 ไฟล์',true);return;}
  await uploadLogoFile(files[0]);
});
window.addEventListener?.('blur',clearLogoDrop);
app.addEventListener('change',async ev=>{
  const t=ev.target,j=job();
  try{
    if(t.matches('[data-brand]')){
      if(t.disabled||!brandLogos.get(t.value)||j.brandId===t.value)return;
      const focused=document.activeElement===t;
      const scrollTop=document.querySelector('.sidebar')?.scrollTop;
      j.brandId=t.value;
      afterCritical();
      const sidebar=document.querySelector('.sidebar');
      if(sidebar&&scrollTop!=null)sidebar.scrollTop=scrollTop;
      if(focused)document.querySelector('#template-brand')?.focus({preventScroll:true});
      return;
    }
    if(t.matches('[data-print-side]')){
      if(!t.checked||!PRINT_SIDE_OPTIONS.some(o=>o.value===t.value)||printSide(j)===t.value)return;
      const focus=t.id;j.printSide=t.value;j.printLocationId=t.value==='standard'?'barrel-standard':'barrel';j.ackNotes=false;
      normalizePlacement(j);afterCritical();document.getElementById(focus)?.focus?.({preventScroll:true});return;
    }
    if(t.matches('[data-sticker-handling]')){
      if(!STICKER_HANDLING_OPTIONS.some(o=>o.value===t.value)||stickerHandling(j)===t.value)return;
      j.stickerHandling=t.value;j.ackNotes=false;afterCritical();
      document.querySelector('#sticker-handling')?.focus({preventScroll:true});return;
    }
    if(t.matches('[data-production-method]')){
      if(setProductionMethod(j,t.value)){normalizePlacement(j);afterCritical();document.querySelector('[data-production-method]')?.focus({preventScroll:true});}
      return;
    }
    if(t.matches('[data-product-brand]')){pendingBrand=t.value;render();return;}
    if(t.matches('[data-product]')){const p=productCatalog().find(p=>p.id===t.value);if(p){applyProductToJob(j,p);pendingBrand='';changed(false);render();}return;}
    if(t.matches('[data-print-location]')){
      if(t.value!=='barrel'&&!profilesFor(PRODUCT).some(p=>p.locationId===t.value))return;
      j.printLocationId=t.value;j.offsetX=0;j.offsetY=0;normalizePlacement(j);afterCritical();return;
    }
    if(t.matches('[data-part-gap]')){j.gapMm=Number(t.value);normalizePlacement(j);afterCritical();return;}
    if(t.matches('[data-text-height]')){j.textHeightPct=Math.max(30,Math.min(150,Number(t.value)||75));normalizePlacement(j);afterCritical();return;}
    if(t.matches('[data-text-side]')){j.textSide=t.value==='left'?'left':'right';afterCritical();return;}
    if(t.matches('[data-tracking]')){updateText(j,'trackingEm',Math.max(0,Math.min(35,Number(t.value)||0))/100);normalizePlacement(j);render();return;}
    if(t.matches('[data-line-size]')){
      const index=Number(t.dataset.lineSize)-1;
      const sizes=[0,1,2].map(i=>fontLineSize(j.textArtwork?.lineSizes?.[i]));
      if(![0,1,2].includes(index))return;
      const size=fontLineSize(t.value);
      t.value=size;
      if(sizes[index]===size)return;
      sizes[index]=size;
      updateText(j,'lineSizes',sizes);normalizePlacement(j);updateLive();
      return;
    }
    if(t.matches('[data-text-line-count]')&&t.checked){
      const count=Number(t.value);
      if(![1,2,3].includes(count)||count===textLineCount(j.textArtwork))return;
      updateText(j,'lineCount',count);normalizePlacement(j);render();
      document.querySelector(`[data-text-line-count][value="${count}"]`)?.focus({preventScroll:true});
      return;
    }
    if(t.matches('[data-font-family],[data-font-weight]')){
      const family=t.matches('[data-font-family]');
      updateText(j,family?'family':'weight',t.value);
      normalizePlacement(j);render();
      document.querySelector(family?'[data-font-family]':'[data-font-weight]')?.focus({preventScroll:true});
      return;
    }
    if(t.matches('#outline-font-file')){
      const file=t.files?.[0];if(!file)return;
      notify('กำลังแปลงข้อความเป็น Vector Paths…');
      const spec=j.textArtwork;
      clearTimeout(outlineStates.get(j)?.timer);
      const attempt={label:'กำลังอ่านไฟล์ฟอนต์…'};
      outlineStates.set(j,attempt);
      updateLive();
      const result=await convertTextToOutlines(file,printableText(spec),spec?.trackingEm||0,printableRows(spec).map(row=>row.size));
      if(job()!==j||j.textArtwork!==spec||artworkMode(j)==='logo'||outlineStates.get(j)!==attempt)return;
      j.logo=result;j.textArtwork={...spec,customFont:true,fontFileName:result.fontFileName,status:'outlined'};
      uploadedFonts.set(j,file);
      outlineStates.delete(j);
      normalizePlacement(j);afterCritical();notify('แปลงเป็นเส้นแล้ว กรุณาตรวจสระ วรรณยุกต์ และรายละเอียดที่ขนาดจริง');return;
    }
    if(t.matches('#catalog-import-file')){
      const f=t.files?.[0];if(!f)return;if(f.size>5_000_000)throw Error('Catalog ใหญ่เกิน 5 MB');
      const data=JSON.parse(await f.text());if(data.app!=='SCCUSTOM-CATALOG'||!Array.isArray(data.products))throw Error('ไม่ใช่ Catalog SCCUSTOM');
      data.products.forEach(p=>{if(!CATALOG_BRANDS.some(b=>b.name===p.brand)||!p.variants?.length||!Number.isFinite(+p.printWidthMm)||!Number.isFinite(+p.printHeightMm))throw Error('Product Master บางรายการไม่ถูกต้อง');saveProductMaster(p);});
      render();notify('นำเข้า Catalog '+data.products.length+' รุ่นแล้ว');return;
    }
    if(t.matches('#logo-file')){
      const f=t.files?.[0];if(!f)return;
      t.value='';await uploadLogoFile(f);return;
    }
    if(t.matches('#project-import')){
      const f=t.files?.[0];if(!f)return;
      if(f.size>2_500_000)throw Error('Project JSON มีขนาดเกิน 2.5 MB');
      const file=JSON.parse(await f.text());const obj=validateImportedJob(file.project,false);
      jobs.unshift({...newJob(),...obj,id:newJob().id,status:'Draft',customerApproved:false,approvedAt:null,ackNotes:false});jobIndex=0;activateJobProduct(job());persist();view='editor';step=1;render();notify('Import Project สำเร็จ (สถานะอนุมัติถูกรีเซ็ต)');return;
    }
    if(t.matches('[name="inkmode"]')){j.sameInk=t.value==='same';afterCritical();return;}
    if(t.matches('[data-variant-toggle]')){j.variants[t.dataset.variantToggle].enabled=t.checked;afterCritical();return;}
    if(t.matches('#select-all-variants')){Object.values(j.variants).forEach(v=>v.enabled=t.checked);afterCritical();return;}
    if(t.matches('[data-qty]')){j.variants[t.dataset.qty].qty=Math.max(0,Math.floor(Number(t.value)||0));afterCritical();return;}
    if(t.matches('[data-shared-ink]')){j.sharedInks[Number(t.dataset.sharedInk)]=t.value;afterCritical();return;}
    if(t.matches('[data-variant-ink]')){j.variants[t.dataset.variantInk].inks[Number(t.dataset.inkIndex)]=t.value;afterCritical();return;}
    if(t.matches('[data-offset]')){j[t.dataset.offset]=Number(t.value)||0;normalizePlacement(j);afterCritical();return;}
    if(t.matches('[data-focus-select]')){j.selectedVariant=t.value;changed(false);render();return;}
    if(t.matches('[data-ack]')){j.ackNotes=t.checked;changed(false);render();return;}
    if(t.matches('[data-approved]')){if(t.checked&&!j.ackNotes){render();notify('กรุณาอ่านและรับทราบข้อควรระวังก่อนบันทึกการอนุมัติ',true);return;}j.customerApproved=t.checked;j.approvalLayoutKey=t.checked?layoutFingerprint(j,PRODUCT):null;j.approvedAt=t.checked?new Date().toISOString():null;j.status=t.checked?'Approved':'Draft';changed(false);render();return;}
  }catch(err){console.error(err);render();notify(err.message||'อ่านไฟล์ไม่สำเร็จ',true);}
});
function refreshStudioSave(){const saved=document.querySelector('[data-studio-save]');if(saved)saved.textContent=studioSaveLabel();}
function updateLineMeasurements(){
  const j=job(),part=position(j).parts.find(p=>p.kind==='text');
  const rows=printableRows(j.textArtwork);
  for(const label of document.querySelectorAll('[data-line-mm]')){
    const index=rows.findIndex(row=>row.index===Number(label.dataset.lineMm)-1);
    const ratio=part?.asset.lineHeights?.[index];
    label.textContent=ratio>0?`${part.asset.vector?'สูงจริง':'สูงประมาณ'} ${(part.height*ratio).toFixed(2)} mm`:'';
  }
}
function updateLive(){
  const j=job();let found=activeVariants(j).find(v=>v.id===j.selectedVariant)||activeVariants(j)[0]||PRODUCT.variants[0];if(!found)return;
  refreshStudioSave();
  const stageStatus=document.querySelector('[data-studio-status]');
  if(stageStatus){const html=studioStatusMarkup(j);if(stageStatus.dataset.liveMarkup!==html){stageStatus.dataset.liveMarkup=html;stageStatus.innerHTML=html;}}
  const board=document.querySelector('#artboard-image');if(board)board.src=svgDataUri(artworkSvg(j,found.id,-1,{guides:true}));
  for(const mark of document.querySelectorAll('.large-product .pen-mark,.physical-pen .pen-mark')){
    mark.src=svgDataUri(artworkSvg(j,found.id));
  }
  const physicalImage=document.querySelector('#physical-artboard-image');if(physicalImage)physicalImage.src=svgDataUri(artworkSvg(j,found.id));
  const p=position(j);
  updateLineMeasurements();
  document.querySelectorAll('[data-composition-size]').forEach(el=>{el.textContent=p.width.toFixed(2)+' × '+p.height.toFixed(2)+' มม.';});
  document.querySelectorAll('[data-offset]').forEach(el=>{el.value=el.dataset.offset==='offsetX'?p.offsetX:p.offsetY;});
  const status=document.querySelector('[data-outline-status]');
  if(status)status.textContent=textOutlineStatus(j);
  const retry=document.querySelector('[data-action="apply-catalog-font"]');
  if(retry)retry.hidden=!(j.textArtwork?.customFont||outlineStates.get(j)?.retry);
  const sample=document.querySelector('.font-sample');if(sample)sample.innerHTML=fontSample(j.textArtwork);
}
let drag=null;
app.addEventListener('pointerdown',ev=>{
  const area=ev.target.closest('[data-drag-area]');if(!area||!job().logo||ev.button!==0)return;
  const rect=area.getBoundingClientRect(),p=position(job());drag={id:ev.pointerId,startX:ev.clientX,startY:ev.clientY,ox:p.offsetX,oy:p.offsetY,width:rect.width,height:rect.height,outerWidth:p.safe.outerWidth,outerHeight:p.safe.outerHeight,area};
  area.setPointerCapture(ev.pointerId);area.classList.add('is-dragging');ev.preventDefault();
});
app.addEventListener('pointermove',ev=>{
  if(!drag||drag.id!==ev.pointerId)return;
  const j=job();j.offsetX=roundMm(drag.ox+(ev.clientX-drag.startX)/Math.max(1,drag.width)*drag.outerWidth);
  j.offsetY=roundMm(drag.oy+(ev.clientY-drag.startY)/Math.max(1,drag.height)*drag.outerHeight);
  updateLive();
});
app.addEventListener('pointerup',ev=>{if(!drag||drag.id!==ev.pointerId)return;drag.area.classList.remove('is-dragging');drag=null;normalizePlacement(job());afterCritical();});
app.addEventListener('pointercancel',ev=>{if(!drag||drag.id!==ev.pointerId)return;job().offsetX=drag.ox;job().offsetY=drag.oy;drag.area.classList.remove('is-dragging');drag=null;updateLive();});
function onScaleViewport(){if(checkScale()&&view==='editor'&&step===3&&studioMode==='physical')render();}
window.addEventListener?.('resize',onScaleViewport);
window.visualViewport?.addEventListener?.('resize',onScaleViewport);
// Show the functional workspace immediately; optional brand-logo checks cannot hold the splash.
render();
const startupSplash=document.getElementById?.('startup-splash');
if(startupSplash){
  const splashStarted=performance.getEntriesByName('sccustom-splash-start')[0]?.startTime??0;
  const exitDurationMs=200;
  const landingDurationMs=1400;
  const elapsed=performance.now()-splashStarted;
  startupSplash.style.setProperty('--startup-exit-delay',`${Math.max(0,landingDurationMs-exitDurationMs-elapsed)}ms`);
  startupSplash.classList.add('startup-ready');
}

app.addEventListener('keydown',ev=>{
  if(artworkPreviewOpen){
    if(ev.key==='Escape'){
      ev.preventDefault();artworkPreviewOpen=false;render();
      document.querySelector('[data-action="open-preview"]')?.focus();return;
    }
    if(ev.key==='Tab'){
      const actions=Array.from(document.querySelectorAll('.artwork-preview-dialog button:not([disabled])'));
      if(!actions.length)return;
      const first=actions[0],last=actions[actions.length-1],active=document.activeElement;
      if(!actions.includes(active)||(ev.shiftKey&&active===first)||(!ev.shiftKey&&active===last)){
        ev.preventDefault();(ev.shiftKey?last:first).focus();
      }
    }
    return;
  }
  if(!languageDialogOpen)return;
  if(ev.key==='Escape'){ev.preventDefault();languageDialogOpen=false;render();document.querySelector('[data-action="language-open"]')?.focus();return;}
  if(ev.key!=='Tab')return;
  const buttons=Array.from(document.querySelectorAll('.language-dialog button:not([disabled])'));
  if(!buttons.length)return;
  const first=buttons[0],last=buttons[buttons.length-1],active=document.activeElement;
  if(!buttons.includes(active)||(ev.shiftKey&&active===first)||(!ev.shiftKey&&active===last)){
    ev.preventDefault();(ev.shiftKey?last:first).focus();
  }
});





// Optional configured brand assets are verified after the first paint; retain document gates.
await brandLogos.initialize(document.baseURI);
if(BRANDS.some(brand=>brandLogos.status(brand.id)!=='unset')) render();
