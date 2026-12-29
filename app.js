import {guestDemoReport, demoMembersPage, updateDemoMember} from './guest-admin-demo.js?v=20261225-demo01';
import {executiveDashboard,reportDates,demoReportDates,reportPeriod,executiveCsv,executiveXlsx} from './executive-dashboard.js?v=guest-admin-demo01';
import {queueAnalytics,resetAnalyticsSession,getAnalyticsJobKey,analyticsSnapshot,flushAnalytics,loadAnalyticsReport,saveReportBU,checkAnalyticsIdentity} from './analytics-client.js?v=20261228-single-login01';
import {mountPrivacy} from './privacy-consent.js?v=analytics-rollout-02';
import {designToolsPage,bindDesignTools} from './design-tools.js?v=20261229-barcode-master01';
import {barcodezyReady,guestBarcodeUrl,openCompanyBarcode,disconnectBarcodezy,warmBarcodezy,companySsoEnabled as isCompanySsoEnabled,prepareCompanySsoIdentity,barcodezyCanManage,barcodezySsoState,beginCompanySso} from './barcode-workspace.js?v=20261229-sso-prod01';
import {utilityPage,bindUtility} from './utility-pages.js';
import {syncWorkspaceDock} from './workspace-dock.js?v=20261222-live-ink';
import {penPlacement,hasFreePlacement,containedPhoto,photoStyle,photoFrame,imagePhotoFrame,dragPenPlacement,artworkCentre,detectPhotoArea} from './pen-area.js';
import {penQuality,qualityPanel,updateQualityPanel,sampleBarrel} from './quality-check.js';
import {stickerPhoto,stickerPhotoSummary,stickerPhotoMessage,prepareStickerPhotos,printSide} from './sticker-photo.js?v=20261215-product-layout';
import {submitTrackerDraft, trackerEndpoint, trackerRecord} from './team-tracker.js';
import {TEAM_TRACKER_ENDPOINT} from './config/team-tracker.js';
import {studioStatus} from './studio-status.js';
import {currentLanguage,changeLanguage,languageDialog,applyUiLanguage} from './i18n.js?v=20261224-dhas-entry';
import {HUB_CONFIG} from './config/hub-config.js?v=20261211-session01';
import {googleProfile,signOutProfile,restoreHubCredential,acceptGoogleIdentityCredential,mountGoogleIdentityButton} from './profile-auth.js?v=20261228-single-login01';
import {CSS_PX_PER_MM,CALIBRATION_MM,calibratePxPerMm,mmToPx,validLength,rulerTicks,displaySignature} from './scale-tools.js';
import {artworkMode,fontLineSize,layoutFingerprint,printableRows,printableText,profilesFor,roundMm,sizeTextRows,textLineCount,textRows,validPrintArea,penOverlayFrame} from './print-layout.js';
import {frameSummary, compositionControls, designReviewControls} from './compose-ui.js';
import { BRANDS, brandLogos, documentBrandName, brandLogoForJob, productBrandLogo } from './brand-logos.js?v=20261214-brand-sheet01';
import {departmentCodes, normalizeDepartment, savedDepartmentEntries} from './config/department-codes.js?v=20261214-dept-defaults03';
import {PRODUCT,INKS,NOTICES,newJob,activeVariants,variantInks,ink,position,logoSize,escapeHtml,relFile,CATALOG_BRANDS,productCatalog,productDisplayName,savedProductMasters,saveProductMaster,applyProductToJob,activateJobProduct,proposedFilename,productionMethod,isEngraving,setProductionMethod,PRODUCTION_METHODS,STICKER_HANDLING_OPTIONS,stickerHandling,stickerHandlingLabel,customPantoneId,printInkSummary,variantDisplayName,setJobProductLength,inkAssignmentStatus,sourceInkSlot,setInkCount,initializeLogoInks,artworkNeedsContrast,rasterLogoAsset,rasterLogoMode,RASTER_LOGO_MODES,setCatalogDemoScope} from './data.js';
import {outlineWithTypeface} from './text-outline.js?v=20261214-sleeve-font01';
import {artworkFontMenu, artworkFontCss, artworkFontName, outlinedFontPreview, artworkTypeface, isArtworkFont, localArtworkFont, addArtworkFont, restoreArtworkFonts} from './artwork-fonts.js?v=20261214-sleeve-font01';
import {folderWorkspace,initFolder,disposeFolder,cleanFolderDraft} from './folder-studio.js?v=folder-gallery-v3';
import {sleeveWorkspace,initSleeve,disposeSleeve,adoptLegacySleeve,cleanSleeveDraft} from './sleeve-studio.js?v=20261215-sleeve-integrated';
import {prepareRoster,printRoster,rosterNames,rosterSettings,rosterWorkspace} from './engraving-roster.js?v=20261214-sleeve-font01';
import {getClientId,setClientId,driveConnected,connectDrive,disconnectDrive,saveJobToDrive,listDriveJobs,fetchDriveJob} from './drive-sync.js';
import {artworkSvg,svgDataUri,processLogo,parseSafeSvg} from './vector.js';
import {downloadDraftProof,renderDraft} from './draft-proof.js?v=20261215-product-layout';
import {artworkSheetPlan} from './artwork-sheet.js?v=20261215-product-layout';
import {readExportAuditHistory,createExportAudit,recordExportAudit,setDemoAuditScope} from './export-audit.js';
import {preflight,canExportProduction,canSeparateProduction,downloadText,exportSvg,exportProductionZip,openPdfPrint,exportDesignReview,downloadBlob} from './exporter.js?v=20261215-product-layout';
import {bindConverter,converterPage} from './converter-ui.js?v=20261216-converter-banner-live';
import {CHANG_BIRD_NAME,CHANG_BIRD_GREETINGS,nextChangBirdGreeting,artworkGuidance,mascotMarkup} from './chang-bird.js?v=20261216-bird-30-inline';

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
const WORKFLOW_NAMES=['เลือกสินค้า และใส่ข้อมูล','จัดวางและปรับสีอาร์ตเวิร์ค','สรุปสีและจำนวนสั่งผลิต','ตรวจแบบ / ส่งออก'];
const ENTRY_KEY='sccustom-entry-mode-v1';
function rememberedEntry(){try{const mode=globalThis.sessionStorage?.getItem(ENTRY_KEY);return (['guest','guest-demo'].includes(mode)&&!googleProfile())||(mode==='google'&&googleProfile())?mode:'';}catch{return '';}}
const guestDemo=()=>rememberedEntry()==='guest-demo';
function setEntry(mode){try{if(mode)globalThis.sessionStorage?.setItem(ENTRY_KEY,mode);else globalThis.sessionStorage?.removeItem(ENTRY_KEY);}catch{}}
const ROUTE_VIEWS=new Set(['home','qr','image','editor','barcode','dashboard','library','converter','reports','profile','help','roster','capabilities','landing','admin-demo']);
function routeFromLocation(){
  const requested=new URLSearchParams(window.location?.search||'').get('view');
  if(requested==='capabilities'||requested==='landing')return requested;
  return rememberedEntry()?(ROUTE_VIEWS.has(requested)?requested:'home'):'landing';
}
let renderedView=null,restoringHistory=false;
function syncRoute(){
  if(deferredAdminView||renderedView===view)return;
  const initial=renderedView===null;renderedView=view;
  if(restoringHistory||!window.history||!window.location?.href)return;
  const url=new URL(window.location.href);
  url.searchParams.set('view',view);url.hash='';
  if(url.href!==window.location.href)window.history[initial?'replaceState':'pushState']({view},'',url.href);
}
let jobs=[],jobIndex=0,view=routeFromLocation(),step=1,previewMode='all',zoom=100,toastTimer=0;
// Restore protected deep links only after the server confirms the remembered credential.
let deferredAdminView=['reports','library'].includes(view)&&rememberedEntry()==='google'&&googleProfile()&&restoreHubCredential()?view:'';
if(deferredAdminView)view='home';
let logoUploadPending=false,logoDragDepth=0;
let studioMode='product',localSaveState='idle',languageDialogOpen=false,artworkPreviewOpen=false;
const studioPanels=new Set();
let screenRate=CSS_PX_PER_MM,screenScaleKey=displaySignature(typeof window==='undefined'?null:window),scaleConfirmed=false,scaleAdjusted=false;
function resetScale(){screenRate=CSS_PX_PER_MM;scaleConfirmed=false;scaleAdjusted=false;screenScaleKey=displaySignature(window);}
function checkScale(){if(screenScaleKey!==displaySignature(window)){resetScale();return true;}return false;}
// UI-only export feedback; never affects production approval.
const draftExportStates=new WeakMap();
let draftExportBusy=false;
const outlineStates=new WeakMap();
const rosterPlans=new WeakMap();
const completedSteps=new WeakMap();
const OTHER_DEPARTMENT='other';
const departmentDrafts=new WeakMap();
let addedDepartments=new Map();
let demoWorkspace=guestDemo();
const workspaceStore=()=>demoWorkspace?STORE+'-admin-demo':STORE;
setCatalogDemoScope(demoWorkspace);setDemoAuditScope(demoWorkspace);
function persist(){
  try{localStorage.setItem(workspaceStore(),JSON.stringify({jobs,jobIndex,addedDepartments:[...addedDepartments]}));localSaveState='saved';return true;}
  catch(err){localSaveState='failed';notify('พื้นที่เก็บข้อมูลเบราว์เซอร์เต็ม กรุณา Export Project JSON สำรอง',true);return false;}
}
function loadWorkspaceJobs(){
  jobs=[];jobIndex=0;addedDepartments=new Map();
  try{
    const stored=JSON.parse(localStorage.getItem(workspaceStore())||'null');
    addedDepartments=savedDepartmentEntries(stored?.addedDepartments);
    if(stored?.jobs?.length&&Array.isArray(stored.jobs)){jobs=stored.jobs;jobIndex=Math.min(Math.max(0,stored.jobIndex||0),jobs.length-1);}
  }catch(e){console.warn('Saved state could not be opened',e);}
  if(!jobs.length){jobs=[newJob()];jobIndex=0;persist();}else{localSaveState='saved';}
  activateJobProduct(jobs[jobIndex]);
}
loadWorkspaceJobs();
const job=()=>jobs[jobIndex];
window.addEventListener?.('storage',event=>{
  if(event.key!==workspaceStore()||!event.newValue)return;
  try{
    for(const [code,name] of savedDepartmentEntries(JSON.parse(event.newValue)?.addedDepartments)){
      if(!addedDepartments.has(code))addedDepartments.set(code,name);
    }
  }catch{/* Keep the current catalogue if another tab writes invalid data. */}
});
let cloudJobs=[],pendingBrand='',lastFontFile=null;
function switchDemoWorkspace(next){
  if(demoWorkspace===next)return;
  demoWorkspace=next;setCatalogDemoScope(next);setDemoAuditScope(next);
  cloudJobs=[];pendingBrand='';step=1;previewMode='all';artworkPreviewOpen=false;
  loadWorkspaceJobs();
}
function e(s){return escapeHtml(s);}
function select(options,selected,attrs=''){
  return `<select ${attrs}>${options.map(o=>`<option value="${e(o.value)}" ${String(selected)===String(o.value)?'selected':''}>${e(o.label)}</option>`).join('')}</select>`;
}
const inkOptions=()=>INKS.map(i=>({value:i.id,label:i.name}));
const CUSTOM_INK='custom-pantone';
const PANTONE_FINDER='https://www.pantone.com/na/en-us/color-finder';
function inkSlot(j,i,variant='',quick=false){
  const id=(variant?j.variants[variant]?.inks:j.sharedInks)?.[i];
  const current=ink(id);
  const opts=[...inkOptions(),...(current.custom?[{value:id,label:current.name}]:[]),{value:CUSTOM_INK,label:'ระบุรหัส Pantone เอง'}];
  if(!current.key&&id!==CUSTOM_INK)opts.unshift({value:'',label:'เลือกสีหมึก'});
  return `<div class="ink-slot"><label>Ink ${i+1} ${select(opts,current.key||id===CUSTOM_INK?id:'',variant?`data-variant-ink="${e(variant)}" data-ink-index="${i}" aria-label="Ink ${i+1}"`:`data-shared-ink="${i}" aria-label="Ink ${i+1}"`)}</label>
    ${quick?`<div class="studio-ink-presets" role="group" aria-label="Ink ${i+1} presets">${INKS.map(c=>`<button type="button" data-action="studio-ink-preset" data-index="${i}" data-variant="${e(variant)}" data-ink="${c.id}" aria-label="Ink ${i+1}: ${e(c.name)}" title="${e(c.name)}" aria-pressed="${id===c.id}"><span style="background:${c.hex}" aria-hidden="true"></span></button>`).join('')}</div>`:''}
    ${id===CUSTOM_INK||current.custom?`<div class="custom-ink"><label>รหัส Pantone <input data-pantone-code maxlength="32" placeholder="เช่น 186 C" value="${e(current.custom?current.key:'')}"></label>
    <label>สีตัวอย่างบนจอ (HEX, ไม่บังคับ) <input data-pantone-hex maxlength="7" placeholder="#..." value="${e(current.previewHex||'')}"></label>
    <div class="custom-ink-actions"><button type="button" class="outline-btn" data-action="save-pantone" data-index="${i}" data-variant="${e(variant)}">ใช้รหัสนี้</button><a class="pantone-finder" href="${PANTONE_FINDER}" rel="noopener noreferrer">เทียบสีใน Pantone Color Finder ↗</a></div>
    <small>${current.custom&&!current.previewHex?'สีเทา = ยังไม่ได้ระบุสีตัวอย่างบนจอ · ':''}สีบนจอใช้เทียบคร่าว ๆ เท่านั้น ให้โรงงานยืนยันจากไกด์ Pantone และชิ้นงานจริง</small></div>`:''}</div>`;
}
function pill(text,kind='neutral'){return `<span class="pill pill-${kind}">${e(text)}</span>`;}
function icon(name,size=18){const paths={
  home:'<path d="m3 10 9-8 9 8v11h-6v-7H9v7H3z"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  barcode:'<path d="M3 5v14m3-14v14m4-14v14m3-14v14m4-14v14m4-14v14"/>',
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
  message:'<path d="M4 4h16v12H9l-5 4z"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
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
function invalidate(){const j=job();if(j.customerApproved){j.customerApproved=false;j.approvedAt=null;j.ackNotes=false;j.approvalLayoutKey=null;j.revision++;j.status='Draft';recordOperational(j,'job.reopened');notify('Artwork เปลี่ยนแปลง: ยกเลิกการอนุมัติและเพิ่ม Revision แล้ว');}}
function changed(critical=true){if(critical)invalidate();job().modifiedAt=new Date().toISOString();persist();}
function currentInkNames(v){if(isEngraving(job()))return 'Engraving';return variantInks(job(),v.id).map(id=>ink(id).short).join(' + ');}
let verifiedHubRole='',verifiedHubEmail='',verifiedHubToken='',verifiedHubOwner=false,roleCheckEpoch=0,roleStatus='idle',roleExpiryTimer=null;
let roleFlight=null,roleBridge=null,roleBridgeToken='',roleVerifiedAt=0;
const ROLE_RECENT_MS=15000;
// The public Google profile is display-only; an Admin must have a valid
// Central Hub credential and a matching server-confirmed account.
const companySsoEnabled=()=>isCompanySsoEnabled(googleProfile()?.email);
function companyBarcodeEligible(){const signed=!guestDemo()&&rememberedEntry()==='google'&&!!restoreHubCredential();const company=String(googleProfile()?.email||'').toLowerCase().endsWith('@dhas.com');return signed&&(company||(companySsoEnabled()?false:adminAccess()));}
function barcodeUpdateNav(){return companySsoEnabled()&&companyBarcodeEligible()?'<button type="button" class="rail-utility" data-action="barcode-master" data-sso-master '+(barcodezyCanManage()?'':'style="display:none"')+' title="อัปเดตข้อมูลสินค้า · สิทธิ์จัดการ Master">'+railIcon('barcode',19)+'<span>อัปเดตข้อมูลสินค้า</span></button>':'';}
function beginBarcodeAfterLogin(){if(!companyBarcodeEligible())return;if(companySsoEnabled())beginCompanySso(()=>restoreHubCredential(),googleProfile()?.email);else if(!barcodezyReady())openCompanyBarcode('master');}
function barcodeMasterControl(){return !companySsoEnabled()&&companyBarcodeEligible()?'<button type="button" class="rail-utility" data-action="barcode-master" title="Barcodezy Master · ข้อมูลภายในบริษัท">'+icon('barcode',19)+' <span>Barcodezy Master <small data-barcode-ready style="display:block;font-size:10px;opacity:.9">'+(barcodezyReady()?'พร้อมใช้งาน':'เชื่อมข้อมูลบริษัท')+'</small></span></button>':'';}
window.addEventListener?.('scbarcodezy:status',e=>{document.querySelectorAll('[data-barcode-ready]').forEach(n=>n.textContent=e.detail.ready?'พร้อมใช้งาน':'เชื่อมข้อมูลบริษัท');document.querySelectorAll('[data-barcode-entry-connect]').forEach(n=>n.style.display=e.detail.ready?'none':'flex');document.querySelectorAll('[data-sso-master]').forEach(n=>n.style.display=e.detail.canManage?'':'none');});
function adminAccess(){
  return !guestDemo() && verifiedHubRole==='Admin' && !!verifiedHubEmail &&
    verifiedHubEmail===googleProfile()?.email && !!verifiedHubToken && verifiedHubToken===restoreHubCredential();
}
function viewAllowed(target){
  if(target==='admin-demo')return guestDemo();
  if(target==='library'||target==='reports')return guestDemo()||adminAccess();
  if(target==='dashboard')return guestDemo()||(!!googleProfile() && rememberedEntry()==='google');
  return ROUTE_VIEWS.has(target);
}
const reportAccess=()=>guestDemo()||adminAccess();
const localCatalogAccess=()=>guestDemo()||adminAccess();
function resetVerifiedRole(){clearExecutiveReport();clearTimeout(roleExpiryTimer);roleExpiryTimer=null;roleCheckEpoch++;roleFlight=null;roleBridge?.close();roleBridge=null;roleBridgeToken='';roleVerifiedAt=0;verifiedHubRole='';verifiedHubEmail='';verifiedHubToken='';verifiedHubOwner=false;roleStatus='idle';}
function settleDeferredAdminView(){
  if(!deferredAdminView)return false;
  const requested=deferredAdminView;deferredAdminView='';
  if(adminAccess())view=requested;
  render();if(view==='reports')void refreshExecutiveReport();return true;
}

function verifyHubRole({force=false}={}){
  const token=restoreHubCredential();
  const previous=verifiedHubRole;
  if(!token){resetVerifiedRole();if(!settleDeferredAdminView()&&(previous||view==='profile'))render();return Promise.resolve();}
  if(roleFlight?.token===token)return roleFlight.promise;
  // Opening Profile or refocusing the tab must not restart a fresh/in-flight
  // verification. This is in-memory display state only, never an API grant.
  if(!force&&roleStatus==='verified'&&verifiedHubToken===token&&verifiedHubEmail===googleProfile()?.email&&
     Date.now()-roleVerifiedAt<ROLE_RECENT_MS){settleDeferredAdminView();return Promise.resolve();}
  if(roleBridgeToken&&roleBridgeToken!==token)resetVerifiedRole();
  const current=++roleCheckEpoch;
  roleStatus='checking';
  const flight={token,promise:null};
  roleFlight=flight;
  flight.promise=(async()=>{
    try{
      if(!roleBridge){
        const {createHubClient}=await import('./hub-client.js?v=20261211-isolated01');
        if(current!==roleCheckEpoch||token!==restoreHubCredential())return;
        roleBridge=createHubClient({bridgeUrl:HUB_CONFIG.bridgeUrl});roleBridgeToken=token;
      }
      const actor=await roleBridge.request('auth.me',token);
      if(current===roleCheckEpoch){
        if(actor?.email===googleProfile()?.email && token===restoreHubCredential()){
          verifiedHubRole=actor.role;verifiedHubEmail=actor.email;verifiedHubToken=token;verifiedHubOwner=actor.owner===true;roleStatus='verified';
          roleVerifiedAt=Date.now();
          clearTimeout(roleExpiryTimer);
          const expiry=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).exp*1000;
          roleExpiryTimer=setTimeout(()=>{if(verifiedHubToken===token){resetVerifiedRole();render();}},Math.max(0,expiry-Date.now()-5000));
        }else resetVerifiedRole();
        // A successful early check must not remount Google's landing button
        // mid-animation. The workspace's first render uses the verified role.
        if(!settleDeferredAdminView()&&view!=='landing'&&(previous!==verifiedHubRole||view==='profile'))render();
      }
    }catch(error){if(current===roleCheckEpoch){resetVerifiedRole();roleStatus=['FORBIDDEN','UNAUTHENTICATED'].includes(error?.code)?'denied':'unavailable';if(!settleDeferredAdminView()&&(previous||view==='profile'||view==='home'))render();}}
    finally{if(roleFlight===flight)roleFlight=null;}
  })();
  return flight.promise;
}
function identityButtonMarkup(){return '<div class="google-identity-slot" data-google-identity role="group" aria-label="Google Login"><span role="status">กำลังโหลด Google Login…</span></div>';}
function currentRoleLabel(){
  if(verifiedHubRole&&verifiedHubToken===restoreHubCredential())return verifiedHubOwner?'Owner / Admin':verifiedHubRole;
  if(roleStatus==='checking')return 'กำลังตรวจสอบสิทธิ์';
  if(!restoreHubCredential())return 'เข้าสู่ระบบ Google ใหม่';
  return roleStatus==='denied'?'ผู้ใช้ทั่วไป':roleStatus==='unavailable'?'ตรวจสอบสิทธิ์ไม่ได้':'บัญชี Google';
}
async function onGoogleIdentity(response){
  if(!['landing','profile'].includes(view)||entryMotionBusy)return;
  try{
    const priorBarcodeEmail=googleProfile()?.email;
    const account=acceptGoogleIdentityCredential(response?.credential,HUB_CONFIG.googleWebClientId);
    if(!account)return;
    if(priorBarcodeEmail!==account.email)disconnectBarcodezy();resetVerifiedRole();resetAnalyticsSession();setEntry('google');switchDemoWorkspace(false);warmBarcodezy();
    // Best-effort entry-time company authorization; if Chrome blocks a popup the home Master CTA remains available.
    await prepareCompanySsoIdentity(account.email);beginBarcodeAfterLogin();
    queueAnalytics('workspace.open');
    // Role validation always runs for the same credential that opened the workspace.
    // Overlap Central Hub verification with the existing branded transition.
    void verifyHubRole();
    if(view==='landing'){await enterWorkspace();notify('เข้าสู่ระบบ Google แล้ว');}else{render();notify('เข้าสู่ระบบ Google แล้ว');}
    void flushAnalytics();
  }catch(error){notify(error.message,true);}
}
function bindIdentityLogin(){
  const container=app.querySelector?.('[data-google-identity]');
  if(container)void mountGoogleIdentityButton(container,HUB_CONFIG.googleWebClientId,onGoogleIdentity,currentLanguage());
}
function profileNav(){
  const account=guestDemo()?null:googleProfile(), label=guestDemo()?'Guest (Admin-Demo)':account?.name||'โปรไฟล์ / เข้าสู่ระบบ';
  return `<button type="button" class="rail-profile" data-action="go-view" data-view="profile" aria-label="${e(label)}" title="${e(label)}"${view==='profile'?' aria-current="page"':''}>
    <span class="profile-avatar" aria-hidden="true">${account?e(Array.from(account.name)[0]?.toUpperCase()||'G'):icon('user',20)}</span>
    <span class="profile-nav-text"><b>${e(label)}</b><small>${account?e(currentRoleLabel()):(guestDemo()?'Demo only':'ใช้งานแบบ Guest')}</small></span>
  </button>`;
}
function accountPage(){
  const account=guestDemo()?null:googleProfile();
  if(guestDemo())return `<main class="content-page profile-page"><div class="page-hero"><div><div class="eyebrow">DEMO ACCOUNT</div><h1>Guest (Admin-Demo)</h1><p>ตัวอย่างหน้าผู้ดูแลระบบ ไม่ใช่สิทธิ์ Admin จริง</p></div><button class="outline-btn" data-action="entry-home">กลับหน้าเข้าสู่ระบบ</button></div><section class="panel profile-card"><h2>Demo workspace</h2><p>ข้อมูลจำลองและงานทดลองแยกจากบัญชีจริง ไม่เชื่อม Central Hub หรือ Google Drive</p><button class="primary-btn" data-action="go-view" data-view="admin-demo">เปิด Admin-Demo / สมาชิกตัวอย่าง</button>${identityButtonMarkup()}</section></main>`;
  return `<main class="content-page profile-page"><div class="page-hero"><div><div class="eyebrow">SCCUSTOM / ACCOUNT</div><h1>โปรไฟล์</h1><p>เลือกเข้าสู่ระบบด้วย Google หรือกลับไปจัดแบบโดยไม่ต้องล็อกอิน</p></div><button type="button" class="outline-btn" data-action="entry-home">กลับหน้าเข้าสู่ระบบ</button></div>
  <section class="panel profile-card" aria-labelledby="profile-account-title"><h2 id="profile-account-title">บัญชี Google</h2>
  ${account?`<p class="profile-account"><strong>${e(account.name)}</strong><span>${e(account.email)}</span></p><button type="button" class="outline-btn" data-action="profile-sign-out">ออกจากโปรไฟล์</button>`:`<p>ตอนนี้ใช้งานแบบ Guest</p>`}
  ${!account||!restoreHubCredential()?identityButtonMarkup():''}
  <div class="profile-hub"><h3>สิทธิ์การใช้งาน</h3><p>${account?e(currentRoleLabel()):'เข้าสู่ระบบเพื่อให้ Central Hub ตรวจสอบบทบาทอัตโนมัติ'}</p>${adminAccess()?`<button type="button" class="primary-btn" data-action="admin-portal">${icon('shield',18)} เปิด Admin / จัดการสิทธิ์</button>`:account&&restoreHubCredential()&&roleStatus==='unavailable'?'<button type="button" class="outline-btn" data-action="retry-role">ตรวจสอบสิทธิ์อีกครั้ง</button>':''}</div><p class="profile-note">จำบัญชีบนเบราว์เซอร์นี้ · สิทธิ์จริงตรวจสอบอัตโนมัติจาก Central Hub</p></section></main>`;
}
function entryPage(){
  const th=currentLanguage()==='th', t=(thai,en)=>th?thai:en;
  const account=googleProfile();
  return `<main class="dhas-entry" aria-label="Smart Artwork Studio">
    <header class="dhas-entry-header"><div class="dhas-entry-brand"><img src="./assets/dhas-designpro-logo.webp" alt="DHAS DESIGNPRO" width="528" height="720"><div><strong>Smart Artwork Studio</strong><small>DHAS · Creative &amp; Print Production</small></div></div>
      <div class="dhas-entry-preferences"><button type="button" data-action="language-open" aria-haspopup="dialog" aria-expanded="${languageDialogOpen}">${icon('globe',18)} ${e(currentLanguage().toUpperCase())}</button><button type="button" data-action="toggle-theme" aria-label="Switch theme">${icon(visualTheme==='dark'?'sun':'moon',20)}</button></div>
    </header>
    <section class="dhas-entry-body"><div class="dhas-entry-card">
      <img class="dhas-entry-logo" src="./assets/dhas-designpro-logo.webp" alt="DHAS DESIGNPRO" width="528" height="720">
      <h2>Smart Artwork Studio</h2><div class="entry-accent" aria-hidden="true"></div>
      <h1>${t('ยินดีต้อนรับ','Welcome back.')}</h1>
      <p>${t('เข้าสู่ระบบด้วย Google หรือเริ่มใช้งานแบบ Guest','Sign in with Google or continue as a guest.')}</p>
      ${account?`<div class="entry-account">${icon('user',20)}<div><small>${t('บัญชี Google ที่จดจำ','Remembered Google profile')}</small><b>${e(account.email)}</b></div></div>${restoreHubCredential()?`<button type="button" class="entry-google" data-action="entry-continue">${t('เข้าใช้งานต่อ','Continue to workspace')} ${icon('arrow',18)}</button>`:''}`:''}
      ${identityButtonMarkup()}
      <button type="button" class="entry-guest" data-action="entry-guest-demo">${icon('user',19)} Guest (Admin-Demo) ${icon('arrow',17)}</button>
      <button type="button" class="entry-capabilities-link" data-action="entry-guest">${t('Guest ปกติ · จัด Artwork','Regular Guest · Artwork tools')}</button>
      <a class="entry-capabilities-link" href="./?view=capabilities" data-action="go-view" data-view="capabilities">${icon('eye',18)} ${t('บริการของเรา','Our services')} ${icon('arrow',17)}</a>
      <small class="entry-note">${t('Admin-Demo แสดงเมนูผู้ดูแลระบบด้วยข้อมูลทดลอง ไม่เปลี่ยนข้อมูลหรือสิทธิ์จริง · Guest ปกติยังใช้ Draft เดิมได้','Admin-Demo previews management using isolated demo data. Regular Guest preserves existing drafts.')}</small>
    </div></section>
    <footer class="dhas-entry-footer">DHAS · Smart Artwork Studio</footer>
  </main>`;
}
const BARCODEZY_URL='https://barcodezyofficial.vercel.app/';
function barcodePage(){
  const th=currentLanguage()==='th', t=(thai,en)=>th?thai:en;
  const cards=[
    ['barcode','Barcode Generator','barcode',t('สร้างบาร์โค้ดเดี่ยวหรือหลายรายการจาก Excel พร้อมตรวจ Check Digit','Generate single or batch barcodes from Excel with check digit validation.'),[['barcode.html',t('สร้างใบเดียว','Single')],['barcode.html?mode=batch',t('สร้างเป็นชุด','Batch')]]],
    ['layers','Template Studio','template',t('แก้ไขข้อความ ราคา และบาร์โค้ดบนฉลากเดิม จัดลง A4 ขนาดจริง','Edit text, price and barcodes on existing labels; lay out at actual A4 size.'),[['studio.html',t('เปิดเครื่องมือ','Open tool')]]],
    ['bag','Carton Studio','carton',t('ออกแบบแบบคลี่กล่องตามขนาดจริง วาง Brand DNA และตรวจภาพจำลอง','Build carton dielines at actual size with brand artwork and preview.'),[['carton.html',t('เปิดเครื่องมือ','Open tool')]]],
    ['sticker','Sticker Studio','sticker',t('จัดแผ่นสติกเกอร์ แยก Artwork และ Die-cut สำหรับงานผลิต','Lay out sticker sheets with separate artwork and die-cut.'),[['sticker.html',t('เปิดเครื่องมือ','Open tool')]]]
  ];
  return `<main class="content-page barcode-tools-page"><div class="page-hero"><div><h1>${t('สร้าง Barcode / Carton','Barcode / Carton')}</h1><p>${t('เลือกเครื่องมือสำหรับงานบาร์โค้ด ฉลาก และบรรจุภัณฑ์','Choose a tool for barcodes, labels and packaging.')}</p></div></div>
    <div class="barcode-tools-grid">${cards.map(([ico,title,img,desc,links])=>`<article class="panel barcode-tool-card"><div class="barcode-tool-visual"><img src="./assets/dhas-tools-${img}.webp" alt="${title}" loading="lazy" width="640" height="360"></div><div class="barcode-tool-copy"><div class="barcode-tool-title"><span>${icon(ico,24)}</span><h2>${title}</h2></div><p>${desc}</p><div class="barcode-tool-actions">${links.map(([path,label])=>`<a href="${ico==='barcode'?guestBarcodeUrl(path.includes('mode=batch')?'batch':'single'):BARCODEZY_URL+path}" ${ico==='barcode'?`data-action="barcode-open" data-barcode-mode="${path.includes('mode=batch')?'batch':'single'}"`:'rel="noopener noreferrer"'} aria-label="${title} · ${label}">${label} ${icon('arrow',16)}</a>`).join('')}</div></div></article>`).join('')}</div>
    <p class="barcode-tools-note">${icon('info',18)} ${t('เครื่องมือเชื่อมต่อกับ Barcodezy โดยใช้ระบบและข้อมูลเดิม กด Back ของเบราว์เซอร์เพื่อกลับมาที่หน้านี้ได้','Tools open in Barcodezy using its existing workflow and data. Use your browser Back button to return.')}</p></main>`;
}


// Public product information: only approved demo assets, no customer jobs or stored data.
function capabilitiesPage(inWorkspace=false){
  const th=currentLanguage()==='th', t=(thai,en)=>th?thai:en;
  const groups=[
    {title:t('สินค้าสั่งทำ','Custom products'),cards:[
      {id:'silkscreen',title:t('สกรีนโลโก้และข้อความ','Logo & text silkscreen'),sub:'Silkscreen',image:'products/quantum/QTM-314231/qtm_314231_pink_side_web_v002.webp',visual:'pen',desc:t('จัดวางแบรนด์บนด้ามปากกาและดูภาพก่อนสั่งผลิต','Place a brand on the pen barrel and preview before ordering.'),features:[t('เลือกรุ่น สีด้าม ด้านพิมพ์ และกรอบพื้นที่พิมพ์เป็นมิลลิเมตร','Choose model, barrel colour, print side and print area in mm'),t('อัปโหลดโลโก้หรือพิมพ์ข้อความ ปรับขนาด ตำแหน่ง ฟอนต์ และสีหมึก 1–2 สี','Upload artwork or type text; adjust size, position, fonts and 1–2 inks'),t('ดูภาพจำลอง ตรวจพื้นที่พิมพ์ และสร้าง Customer Proof','Preview, check print area and create customer proof')]},
      {id:'engraving',title:t('แกะสลักชื่อและข้อความ','Personalised engraving'),sub:'Laser Engraving',image:'products/quantum/QTM-314231/qtm_314231_purple_side_web_v002.webp',visual:'pen',desc:t('ทำแบบของขวัญองค์กรและงานที่ต้องเปลี่ยนชื่อหลายรายการ','Personalise corporate gifts and jobs with multiple names.'),features:[t('จัดข้อความและฟอนต์ในพื้นที่ที่กำหนด','Fit text and fonts into the defined area'),t('สร้างรายการชื่อหลายรายการและตรวจความยาว','Prepare a roster of names and check fit'),t('ดูขนาดอ้างอิงและจัดทำใบปรู๊ฟก่อนผลิต','Review reference size and prepare proof')]},
      {id:'sleeve',title:t('ออกแบบปลอกสวมกล่อง','Sleeve design'),sub:'Sleeve Studio',image:'dhas-entry-workspace.webp',desc:t('เตรียมปลอกบรรจุภัณฑ์สำหรับสินค้าและชุดของขวัญ','Prepare sleeves for products and gift sets.'),features:[t('ระบุขนาดจริงและวาง Artwork บนแบบคลี่','Enter dimensions and place artwork on the dieline'),t('ดูภาพจำลอง 3D และตรวจแนวพับกับแนวตัด','Review the 3D mockup, folds and cuts'),t('ส่งออกใบปรู๊ฟ PDF และแบบคลี่ SVG ตามเงื่อนไขของระบบ','Export PDF proof and SVG dieline when ready')]}
    ]},
    {title:t('บาร์โค้ด ฉลาก และบรรจุภัณฑ์','Barcodes, labels & packaging'),cards:[
      {id:'barcode',title:t('สร้างบาร์โค้ด','Barcode Generator'),sub:'EAN-13 / ITF-14',image:'dhas-tools-barcode.webp',desc:t('สร้างฉลากสินค้าและบาร์โค้ดสำหรับงานเดี่ยวหรือหลายรายการ','Create product labels and barcodes for single or batch jobs.'),features:[t('ตรวจ Check Digit และเลือกชนิดฉลาก / GTIN','Validate check digits and choose label / GTIN type'),t('สร้างใบเดียวหรือเป็นชุดจากข้อมูล Excel','Single or batch creation from Excel data'),t('ส่งออกไฟล์ฉลากตามรูปแบบที่เครื่องมือรองรับ','Export labels in supported formats')]},
      {id:'template',title:t('จัดทำฉลากจาก Template','Template Studio'),sub:'Label Artwork',image:'dhas-tools-template.webp',desc:t('ปรับข้อมูลบนฉลากเดิมโดยไม่ต้องเริ่มจัดหน้าใหม่ทุกครั้ง','Update information on existing labels without starting over.'),features:[t('แก้ไขข้อความ ชื่อสินค้า ราคา และบาร์โค้ด','Edit text, product name, price and barcode'),t('จัดตำแหน่งข้อมูลบน Template และจัดลง A4','Position fields and lay out on A4'),t('ตรวจขนาดก่อนนำไฟล์ไปพิมพ์','Check dimensions before printing')]},
      {id:'carton',title:t('ออกแบบกล่องสินค้า','Carton Studio'),sub:'Carton & Dieline',image:'dhas-tools-carton.webp',desc:t('เตรียมงานกล่องและตรวจรูปทรงจากแบบคลี่','Prepare carton artwork and review shape from the dieline.'),features:[t('กำหนดขนาดกล่องและสร้างแบบคลี่','Set carton dimensions and build a dieline'),t('วางองค์ประกอบแบรนด์และข้อมูลบนด้านต่าง ๆ','Place brand artwork and information on panels'),t('ตรวจภาพจำลองก่อนเตรียมงานผลิต','Review the preview before production preparation')]},
      {id:'sticker',title:t('จัดวางสติกเกอร์','Sticker Studio'),sub:'Sticker Layout & Die-cut',image:'dhas-tools-sticker.webp',desc:t('จัดแผ่นสติกเกอร์เพื่อเตรียมไฟล์สำหรับพิมพ์และตัด','Arrange sticker sheets for printing and cutting.'),features:[t('จัดวางชิ้นงานหลายชิ้นบนพื้นที่แผ่น','Arrange multiple designs on a sheet'),t('แยกชั้น Artwork และ Die-cut','Keep artwork and die-cut separate'),t('ตรวจการจัดวางและระยะก่อนส่งผลิต','Check layout and spacing before production')]}
    ]},
    {title:t('เครื่องมือเตรียมไฟล์','File preparation'),cards:[
      {id:'converter',title:t('แปลงไฟล์งานผลิต','File Converter'),sub:'File Conversion',image:'converter-banner-bg.webp',desc:t('เตรียมไฟล์ให้อยู่ในรูปแบบที่เหมาะกับขั้นตอนถัดไป','Convert files into suitable formats for the next workflow.'),features:[t('PLT / HPGL → SVG, PDF หรือ PNG','PLT / HPGL → SVG, PDF or PNG'),t('SVG → PNG, JPEG, WebP; สลับรูปแบบภาพ PNG / JPEG / WebP','SVG → PNG, JPEG, WebP; convert between PNG / JPEG / WebP'),t('RAR → ZIP; รองรับหลายไฟล์ตามชนิดและขนาดที่ระบบกำหนด','RAR → ZIP; batch conversion within supported types and limits')]}
    ]}
  ];
  const all=groups.flatMap(g=>g.cards); all.push({id:'folder',title:t('ออกแบบแฟ้มสั่งทำ','Custom folder design'),sub:'Custom Folder Studio',image:'dhas-entry-workspace.webp',desc:t('จัดวางอาร์ตเวิร์คบนแบบแฟ้ม','Prepare artwork on folder templates.'),features:[t('เลือกแบบแฟ้มและกำหนดขนาด','Choose folder template and dimensions'),t('จัดวางปกหน้าและปกหลัง','Lay out front and back covers'),t('ตรวจแบบและขนาดอ้างอิง','Review layout and reference dimensions')]},{id:'qr',title:t('สร้าง QR Code','QR code creation'),sub:'QR Code Studio',image:'design-tools/qr.webp',desc:t('สร้าง QR Code สำหรับลิงก์และข้อความ','Create QR codes for links and text.'),features:[t('ระบุลิงก์หรือข้อความ','Enter a link or text'),t('ดูภาพ QR Code ก่อนส่งออก','Preview the QR code'),t('ส่งออก PNG และ SVG','Export PNG and SVG')]},{id:'image',title:t('ลบพื้นหลัง','Background removal'),sub:'Background Remover',image:'design-tools/image.webp',desc:t('เตรียมภาพที่มีพื้นหลังสีเรียบ','Prepare images with solid backgrounds.'),features:[t('เลือกภาพต้นฉบับ','Select a source image'),t('ลบพื้นหลังสีเรียบ','Remove solid backgrounds'),t('เปรียบเทียบภาพก่อนและหลัง','Compare before and after')]},{id:'enhance',title:t('ปรับคุณภาพภาพ','Image enhancement'),sub:'Image Enhancer',image:'design-tools/image.webp',desc:t('ปรับภาพเพื่อเตรียมงานออกแบบ','Adjust images for design preparation.'),features:[t('ปรับความคมชัด','Adjust sharpness'),t('ปรับสี','Adjust colour'),t('ขยายภาพและตรวจผล','Upscale and review results')]});
  groups.splice(0,groups.length,...[
    ['สินค้าสั่งทำ','Product Customization',['silkscreen','engraving']],
    ['ออกแบบบรรจุภัณฑ์','Packaging Design',['carton','sleeve','folder']],
    ['บาร์โค้ดและฉลาก','Barcode & Label',['barcode','qr','template','sticker']],
    ['เครื่องมือเตรียมไฟล์','Design Utilities',['converter','image','enhance']]
  ].map(([thai,en,ids])=>({title:t(thai,en),cards:ids.map(id=>all.find(c=>c.id===id))})));
  const stories={
    folder:t('เตรียมแบบแฟ้มก่อนส่งตรวจ','Prepare folder artwork for review.'),qr:t('เชื่อมสื่อสิ่งพิมพ์กับข้อมูลดิจิทัล','Connect print with digital information.'),image:t('เตรียมภาพสำหรับจัดวางในงานออกแบบ','Prepare images for artwork placement.'),enhance:t('ปรับภาพให้เหมาะกับงานถัดไป','Prepare images for the next workflow.'),
    silkscreen:t('สร้างของพรีเมียมที่จดจำแบรนด์ได้ง่าย ตั้งแต่งานแจก งานประชาสัมพันธ์ ไปจนถึงชุดของขวัญองค์กร','Create memorable branded products for promotions, events and corporate gifts.'),
    engraving:t('เพิ่มความเฉพาะตัวให้สินค้าแต่ละชิ้น ด้วยชื่อหรือข้อความที่ไม่ซ้ำกัน เหมาะกับของขวัญและงานองค์กร','Personalise each item with names or messages for corporate gifting.'),
    sleeve:t('เปลี่ยนกล่องมาตรฐานให้กลายเป็นบรรจุภัณฑ์เฉพาะแคมเปญ โดยตรวจรูปทรงและความพอดีก่อนผลิต','Turn standard boxes into campaign-ready packaging with a fit check before production.'),
    barcode:t('ลดงานคีย์ข้อมูลซ้ำและลดความคลาดเคลื่อนในการเตรียมฉลากหลาย SKU','Reduce repetitive data entry and errors when preparing multiple SKU labels.'),
    template:t('รักษามาตรฐานฉลากให้เหมือนกันทุก SKU และปรับเฉพาะข้อมูลที่เปลี่ยน','Keep label designs consistent while updating only changing data.'),
    carton:t('เชื่อมงานโครงสร้างกล่องกับ Artwork ให้เห็นภาพก่อนส่งต่อฝ่ายผลิต','Connect packaging structure with artwork before handing off to production.'),
    sticker:t('จัดพื้นที่พิมพ์เป็นระบบและเตรียมแนวตัดแยกจาก Artwork','Organise print space and keep cutting paths separate from artwork.'),
    converter:t('เตรียมไฟล์สำหรับการตรวจแบบหรือส่งต่อฝ่ายผลิต โดยเลือกสกุลไฟล์ให้เหมาะกับงาน','Prepare files for proofing and production handoff in suitable formats.')
  };
  const card=c=>{
    const target=['silkscreen','engraving','sleeve','folder'].includes(c.id)?'editor':c.id==='converter'?'converter':c.id==='qr'?'qr':['image','enhance'].includes(c.id)?'image':'barcode';
    return `<article class="capability-card" data-capability="${c.id}" id="service-${c.id}"><div class="capability-visual${c.visual==='pen'?' capability-pen':''}"><img src="./assets/${c.image}" alt="${e(c.sub)}" loading="lazy" decoding="async"><div class="capability-image-caption">${c.visual==='pen'?t('ภาพตัวอย่างสินค้า','Product reference'):c.id==='sleeve'?t('ภาพประกอบงานบรรจุภัณฑ์','Packaging reference'):c.sub}</div></div><div class="capability-card-body"><span class="capability-subtitle">${c.sub}</span><h3>${c.title}</h3><p class="capability-description">${c.desc}</p><p class="capability-benefit">${stories[c.id]}</p><ul>${c.features.map(f=>`<li>${icon('check',19)}<span>${f}</span></li>`).join('')}</ul><button class="capability-story-link" data-action="go-view" data-view="${inWorkspace?target:'landing'}">${t('เริ่มใช้งาน','Get started')} ${icon('arrow',18)}</button></div></article>`;
  };
  return `<main class="capabilities-page${inWorkspace?' capabilities-in-workspace content-page':''}" aria-label="${t('บริการของเรา','Our services')}">
    ${inWorkspace?'':`<header class="capabilities-header"><a class="dhas-entry-brand" href="./" aria-label="DHAS DESIGNPRO"><img src="./assets/dhas-designpro-logo.webp" alt="DHAS DESIGNPRO" width="528" height="720"><div><strong>Smart Artwork Studio</strong><small>DHAS · Creative &amp; Print Production</small></div></a><div class="dhas-entry-preferences"><button type="button" data-action="language-open" aria-haspopup="dialog" aria-expanded="${languageDialogOpen}">${icon('globe',18)} ${e(currentLanguage().toUpperCase())}</button><button type="button" data-action="toggle-theme" aria-label="Switch theme">${icon(visualTheme==='dark'?'sun':'moon',20)}</button><a class="capability-start" href="./">${t('เริ่มใช้งาน','Get started')} ${icon('arrow',18)}</a></div></header>`}
    <section class="capability-hero"><div class="capability-hero-copy"><span class="capability-hero-label">${t('บริการของเรา · เราทำอะไรได้บ้าง','Our services · What we do')}</span><h1>${t('จากไอเดีย\nสู่ชิ้นงานจริง','From idea\nto real product')}</h1><p>${t('ออกแบบสินค้าสั่งทำ สร้างบาร์โค้ด และเตรียมบรรจุภัณฑ์ในเวิร์กโฟลว์เดียว ตั้งแต่การจัดวางอาร์ตเวิร์คจนถึงการตรวจแบบก่อนผลิต','Design custom products, create barcodes and prepare packaging in one workflow, from artwork layout to production proof.')}</p><a class="capability-start" href="#service-silkscreen">${t('สำรวจบริการทั้งหมด','Explore our services')} ${icon('arrow',18)}</a></div><div class="capability-hero-image"><img src="./assets/dhas-entry-workspace.webp" alt="${t('พื้นที่ทำงานออกแบบบรรจุภัณฑ์','Packaging design workspace')}"></div></section>
    <div class="capability-content"><nav class="capability-jump" aria-label="${t('หมวดบริการ','Service categories')}">${groups.map((g,i)=>`<a href="#service-group-${i}">${g.title} ${icon('arrow',16)}</a>`).join('')}</nav>${groups.map((g,i)=>`<section class="capability-group" id="service-group-${i}"><div class="capability-group-head"><h2>${g.title}</h2><span>${i===0?t('เปลี่ยนสินค้าให้เป็นเอกลักษณ์ของแบรนด์','Make every product your own'):i===1?t('เตรียมโครงสร้างและอาร์ตเวิร์คบรรจุภัณฑ์','Prepare packaging structure and artwork'):i===2?t('จัดการข้อมูลและฉลากอย่างเป็นระบบ','Organise data and labels'):t('เตรียมไฟล์ก่อนเข้าสู่กระบวนการถัดไป','Prepare files for the next step')}</span></div><div class="capability-grid">${g.cards.map(card).join('')}</div></section>`).join('')}
      <section class="capability-review"><h2>${t('จากแบบจำลองสู่ไฟล์ส่งต่อ','From preview to production review')}</h2><div class="capability-review-grid"><div>${icon('bag',24)}<h3>${t('เลือกสินค้า','Product Master')}</h3><p>${t('เลือกรุ่นและสีที่มีในระบบ พร้อมสเปกพื้นที่พิมพ์อ้างอิง','Select available models and colours with reference print area.')}</p></div><div>${icon('eye',24)}<h3>${t('ตรวจแบบก่อนผลิต','Customer Proof')}</h3><p>${t('ตรวจตำแหน่ง ขนาด และสีจากภาพจำลองก่อนอนุมัติ','Review position, dimensions and colour in the preview.')}</p></div><div>${icon('download',24)}<h3>${t('เตรียมไฟล์ส่งต่อ','Production export')}</h3><p>${t('ส่งออกใบปรู๊ฟ PDF และไฟล์ผลิต SVG / ZIP เมื่อผ่านเงื่อนไข','Export PDF proof and SVG / ZIP production files when checks pass.')}</p></div></div></section>
      <p class="capability-production-note">${icon('info',18)} <span>${t('ภาพเป็นตัวอย่างเพื่อสื่อสารรูปแบบงาน ผลผลิตจริงขึ้นอยู่กับวัสดุ พื้นที่พิมพ์ สี และการตรวจสอบของโรงงาน งาน Barcode / Carton เปิดผ่าน Barcodezy และงาน Guest บันทึกในเบราว์เซอร์ที่ใช้งาน','Images illustrate possible layouts. Actual production depends on material, print area, ink and factory review. Barcode / Carton tools open in Barcodezy; guest drafts are stored in the current browser.')}</span></p>
      <div class="capability-end"><a href="./" data-action="go-view" data-view="${inWorkspace?'editor':'landing'}" class="capability-start">${t('เริ่มใช้งาน Smart Artwork Studio','Start using Smart Artwork Studio')} ${icon('arrow',18)}</a></div>
    </div>
  </main>`;
}

let capabilityObserver;
function bindCapabilityMotion(){
 capabilityObserver?.disconnect();
 const page=app.querySelector?.('.capabilities-page');
 if(!page||typeof IntersectionObserver!=='function'||typeof window.matchMedia!=='function'||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const nodes=page.querySelectorAll('.capability-card,.capability-review-grid>div,.capability-group-head');
 capabilityObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('cap-motion-visible');capabilityObserver.unobserve(entry.target);}}},{threshold:.08});
 nodes.forEach((node,i)=>{node.style.setProperty('--cap-delay',node.parentElement.classList.contains('capability-review-grid')? (i%3)*150+'ms':'0ms');node.classList.add('cap-motion-pending');capabilityObserver.observe(node);});
 page.querySelectorAll('.capability-jump a,.capability-hero a[href^="#"]').forEach(link=>link.addEventListener('click',event=>{const target=page.querySelector(link.getAttribute('href'));if(target){event.preventDefault();target.scrollIntoView({behavior:'smooth',block:'start'});}}));
}

function railIcon(name,size=19){const paths={"home":"<path d=\"M3 10 10.7 3.3a2 2 0 0 1 2.6 0L21 10v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z\"/><path d=\"M9 21v-8a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v8\"/>","pen":"<path d=\"m15 4 5 5M3 21l2-6L16 4a3.5 3.5 0 0 1 5 5L10 20Z\"/>","barcode":"<path d=\"M3 8V4a1 1 0 0 1 1-1h4m8 0h4a1 1 0 0 1 1 1v4m0 8v4a1 1 0 0 1-1 1h-4m-8 0H4a1 1 0 0 1-1-1v-4M7 7v10m3-10v10m4-10v10m3-10v10\"/>","file":"<path d=\"M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z\"/><path d=\"M14 2v5a1 1 0 0 0 1 1h5M8 13h8m-8 4h8\"/>","bag":"<path d=\"M6 7h12a2 2 0 0 1 2 2l1 11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2L4 9a2 2 0 0 1 2-2Z\"/><path d=\"M9 10V5a3 3 0 0 1 6 0v5\"/>","convert":"<path d=\"m16 3 5 5-5 5M21 8H7a4 4 0 0 0-4 4m5 9-5-5 5-5m-5 5h14a4 4 0 0 0 4-4\"/>","chart":"<rect x=\"3\" y=\"13\" width=\"4\" height=\"7\" rx=\"1\"/><rect x=\"10\" y=\"9\" width=\"4\" height=\"11\" rx=\"1\"/><rect x=\"17\" y=\"3\" width=\"4\" height=\"17\" rx=\"1\"/><path d=\"M2 23h20\"/>","eye":"<rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.7\"/><circle cx=\"17.5\" cy=\"6.5\" r=\"3.5\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.7\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.7\"/>"};return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||paths.home}</svg>`;}
function header(){
  const links=[['home','home',currentLanguage()==='th'?'หน้าแรก':'Home'],['editor','pen',currentLanguage()==='th'?'สินค้าสั่งทำ Customize':'Customize'],['barcode','barcode','สร้าง Barcode / Carton'],['dashboard','file','งานของฉัน'],['library','bag','คลังสินค้า'],['converter','convert','แปลงไฟล์'],['reports','chart','รายงาน'],['capabilities','eye',currentLanguage()==='th'?'บริการของเรา':'Our services']];
  return `<header class="topbar" aria-label="SCCUSTOM navigation">
    <div class="rail-brand"><a class="app-logo sc-custom-logo" href="#" data-action="go-view" data-view="home" title="DHAS DESIGNPRO · Smart Artwork Studio"><img src="./assets/dhas-designpro-logo.webp" alt="DHAS DESIGNPRO" width="528" height="720" decoding="async"><span class="rail-studio-name">Smart Artwork<br>Studio</span></a></div>
    <nav class="topnav" aria-label="Primary">${links.filter(([id])=>viewAllowed(id)).map(([id,ico,label])=>`${id==='converter'?barcodeUpdateNav():''}<button data-action="go-view" data-view="${id}" class="${view===id?'nav-active':''}"${view===id?' aria-current="page"':''} title="${label}">${railIcon(ico,19)}<span>${label}</span></button>`).join('')}</nav>
    <div class="rail-spacer"></div>
    <div class="rail-footer" aria-label="Workspace preferences">
      <div class="rail-footer-heading">PREFERENCES</div>
      <button type="button" class="rail-utility rail-theme" data-action="toggle-theme" aria-label="Switch to ${visualTheme==='dark'?'light':'dark'} mode" aria-pressed="${visualTheme==='dark'}">
        ${icon(visualTheme==='dark'?'moon':'sun',19)} <span>${visualTheme==='dark'?'Dark mode':'Light mode'}</span>
        <span class="theme-track" aria-hidden="true"><span class="theme-knob"></span></span>
      </button>
      <button type="button" class="language-trigger rail-utility" data-action="language-open" aria-haspopup="dialog" aria-expanded="${languageDialogOpen}" aria-label="Select website language">${icon('globe',19)}<span>ภาษา · ${currentLanguage().toUpperCase()}</span></button>
      <button class="rail-utility rail-help" type="button" data-action="go-view" data-view="help">${icon('help',19)} <span>คู่มือการใช้งาน</span></button>
      ${guestDemo()?'<button type="button" class="rail-utility rail-admin" data-action="go-view" data-view="admin-demo" title="Admin-Demo · สมาชิกตัวอย่าง">'+icon('shield',19)+'<span>Admin-Demo</span></button>':adminAccess()?'<button type="button" class="rail-utility rail-admin" data-action="admin-portal" title="Admin · จัดการสมาชิกและสิทธิ์">'+icon('shield',19)+'<span>Admin</span>'+icon('open',14)+'</button>':''}
      ${barcodeMasterControl()}
      ${profileNav()}
    </div>
  </header>`;
}
function brandLogoSmall(logo){return logo?`<img alt="" src="${e(logo.url)}">`:'<span class="brand-placeholder">ยังไม่ได้เลือกโลโก้</span>';}
function documentBrandHint(j){
  if(brandLogoForJob(j))return '';
  return `<p class="brand-doc-hint">ยังไม่มีโลโก้พร้อมใช้สำหรับ ${e(documentBrandName(j))} · ใช้ชื่อแบรนด์ในเอกสารแทน</p>`;
}
let lastChangBirdGreeting=-1;
function aiAssistMenu(){
  const th=currentLanguage()==='th';
  return `<details class="ai-assist" data-ai-assist>
    <summary class="ai-assist-trigger" aria-label="${e(CHANG_BIRD_NAME)}" title="${e(CHANG_BIRD_NAME)}" aria-describedby="chang-bird-tip">
      ${mascotMarkup()}
    </summary>
    <section class="ai-assist-panel" aria-label="${e(CHANG_BIRD_NAME)}">
      <div class="ai-assist-heading"><strong>${e(CHANG_BIRD_NAME)}</strong><small>${th?'ยังไม่ได้เชื่อมต่อบริการ':'Services are not connected yet'}</small></div>
      <div class="ai-service"><span class="ai-service-icon ai-chat">${icon('message',19)}</span><b>Google Chat</b><small>${th?'เตรียมเชื่อมต่อ':'Coming soon'}</small></div>
      <div class="ai-service"><span class="ai-service-icon ai-gmail">${icon('mail',19)}</span><b>Gmail</b><small>${th?'เตรียมเชื่อมต่อ':'Coming soon'}</small></div>
      <div class="ai-service"><span class="ai-service-icon ai-other">${icon('layers',19)}</span><b>${th?'บริการอื่น ๆ':'Other services'}</b><small>${th?'เร็ว ๆ นี้':'Coming soon'}</small></div>
    </section>
  </details>`;
}
function currentBirdGuide(j=job()){
  const issues=step===3||step===4?preflight(j):[];
  const checks=step===3&&!issues.some(i=>i.code==='artwork'&&i.level==='block')?penQuality(position(j),{photoArea:j.autoPrintArea?.key===areaKey(j)?j.autoPrintArea:null}):[];
  return artworkGuidance({stage:step,pendingBrand,hasProduct:Boolean(PRODUCT.id),customer:String(j.customer||'').trim(),representative:String(j.representative||'').trim(),lengthKnown:Boolean(PRODUCT.verified||PRODUCT.lengthSource==='manual'),uploading:logoUploadPending,issues,
    edgeRisk:checks.some(c=>['Safe Zone','Edge QA'].includes(c.name)&&['warn','fail'].includes(c.state)),
    smallArtwork:checks.some(c=>c.name==='ความอ่านง่าย'&&c.state==='warn'),
    selectedColours:activeVariants(j).length,inkReview:step===2&&printInkSummary(j).kind==='review',saveFailed:localSaveState==='failed'},currentLanguage());
}
function birdGuideMarkup(j){
  const guide=currentBirdGuide(j);
  return `<div class="chang-bird-inline">
    <div class="chang-bird-guide" data-chang-bird-guide data-tone="${guide.tone}">
      <span id="chang-bird-tip" data-chang-bird-tip role="status" aria-live="polite" aria-atomic="true">${e(guide.text)}</span>
    </div>
    ${aiAssistMenu()}
  </div>`;
}
function refreshBirdGuide(){
  if(view!=='editor'||otherEditorActive())return;
  const bubble=app.querySelector?.('[data-chang-bird-guide]');
  if(!bubble)return;
  const text=bubble.querySelector('[data-chang-bird-tip]'),guide=currentBirdGuide();
  if(text&&text.textContent!==guide.text)text.textContent=guide.text;
  bubble.dataset.tone=guide.tone;
}
function workflowRibbon(){
  const j=job();
  const stageLabels=currentLanguage()==='th'?['ก่อนหน้า','กำลังทำ','ถัดไป']:['Previous','Current','Next'];
  const currentIndex=WORKFLOW_STAGES.indexOf(step);
  const completed=completedSteps.get(j);
  const doneLabel=currentLanguage()==='th'?'เสร็จแล้ว':'Done';
  const brand=pendingBrand?productBrandLogo(pendingBrand):brandLogoForJob(j);
  return `<section class="workflow-ribbon" aria-label="Artwork workflow">
    <div class="workflow-topline">
      <div class="ribbon-context" role="group" aria-label="Job actions">
        <div class="ribbon-identity">
          ${brand?`<img class="ribbon-brand-logo" src="${e(brand.url)}" alt="${e(brand.name)}" width="2048" height="864">`:pendingBrand?`<span class="ribbon-job">${e(pendingBrand)}</span>`:''}
          <span class="ribbon-job" title="${e(j.id)}">${icon('file',20)} <b>${e(j.id)}</b></span>
          <span class="ribbon-status">${pill(j.status,j.customerApproved?'success':'warning')}</span>
        </div>
        ${birdGuideMarkup(j)}
        <div class="ribbon-actions">
          <span class="ribbon-save-state" data-studio-save>${studioSaveLabel()}</span>
          <button type="button" class="outline-btn ribbon-save" data-action="save" aria-label="บันทึกร่าง">${icon('save',17)} <span>บันทึกร่าง</span></button>
          <button type="button" class="ribbon-preview" data-action="open-preview" aria-haspopup="dialog" aria-label="เปิด Preview เอกสาร Artwork">${icon('eye',19)} <span>Preview</span></button>
        </div>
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
function croppedPenImage(v,j=job(),side=printSide(j),alt=''){
  const metrics=photoFrame(v.photoFrame),style=photoStyle(metrics);
  return `<div class="pen-photo-window" style="--photo-aspect:${style.aspect};--source-width:${style.widthPct}%;--source-left:${style.leftPct}%"><img class="pen-photo${side==='standard'?' pen-photo-flipped':''}" data-photo-frame="${e(JSON.stringify(metrics))}" data-sticker-photo="${e(v.id)}" src="${jobPhoto(v,j)}" alt="${e(alt)}"></div>`;
}
function photoGeometry(photo){
  const window=photo.closest?.('.pen-photo-window'),r=(window||photo).getBoundingClientRect(),f=imagePhotoFrame(photo);
  if(!photo.naturalWidth||!photo.naturalHeight)return null;
  return containedPhoto(r.width,r.height,f.right-f.left,f.height);
}
function syncPenPhotoFrames(){
  const j=job(),f=position(j).safe,overlay=penOverlayFrame(f,PRODUCT.lengthMm,j);
  for(const frame of document.querySelectorAll('.pen-placement-frame')){
    const hostEl=frame.closest('.pen-preview'),photo=hostEl?.querySelector('.pen-photo'),g=photo?photoGeometry(photo):null;
    if(!g)continue;
    const host=hostEl.getBoundingClientRect(),rect=(photo.closest?.('.pen-photo-window')||photo).getBoundingClientRect();
    frame.style.width=g.width*overlay.widthPct/100+'px';
    frame.style.left=rect.left-host.left+g.x+g.width/2+'px';
    frame.style.top=rect.top-host.top+g.y+g.height/2+'px';
    frame.style.setProperty('--placement-x',overlay.shiftXPct+'%');
    frame.style.setProperty('--placement-y',overlay.shiftYPct+'%');
  }
}
function areaKey(j){
  const centre=artworkCentre(position(j),j);
  return JSON.stringify([j.productId,j.selectedVariant,printSide(j),stickerHandling(j),PRODUCT.lengthMm,PRODUCT.variants.find(v=>v.id===j.selectedVariant)?.photoFrame,centre.x,centre.y]);
}
function areaReference(j){
  const p=position(j),a=j.autoPrintArea;
  if(a?.key===areaKey(j)&&Number.isFinite(a.width)&&Number.isFinite(a.height)&&a.width>0&&a.height>0)
    return a.width.toFixed(2)+' × '+a.height.toFixed(2)+' mm · ประมาณจากภาพ';
  if(p.safe.verified)return p.safe.outerWidth+' × '+p.safe.outerHeight+' mm · Master';
  if(validPrintArea(j.printAreaOverride,PRODUCT))return p.safe.outerWidth+' × '+p.safe.outerHeight+' mm · ระบุเอง';
  return p.width>0&&p.height>0?p.width.toFixed(2)+' × '+p.height.toFixed(2)+' mm · ขนาด Artwork':'รอภาพและ Artwork';
}
function areaPosition(j){
  const p=position(j),c=artworkCentre(p,j);
  const length=PRODUCT.lengthMm;
  return 'Artwork '+p.width.toFixed(2)+' × '+p.height.toFixed(2)+' mm · X '+(length/2+c.x).toFixed(2)+' mm จากปลายหัวปากกา · Y '+c.y.toFixed(2)+' mm จากแนวกลาง'+(PRODUCT.previewOnly&&!PRODUCT.lengthSource?' · ความยาวอ้างอิง':'');
}
function refreshAutoArea(save=true){
  if(view!=='editor'||otherEditorActive())return;
  const j=job(),p=position(j),v=activeVariants(j).find(v=>v.id===j.selectedVariant)||activeVariants(j)[0];
  if(!v)return;
  const photo=document.querySelector('.pen-side-figure[data-pen-side="'+printSide(j)+'"] .pen-photo')||
    [...document.querySelectorAll('[data-sticker-photo]')].find(el=>el.dataset.stickerPhoto===v.id);
  if(photo?.complete&&photo.naturalWidth){
    const a=detectPhotoArea(photo,PRODUCT.lengthMm,artworkCentre(p,j),photo.classList.contains('pen-photo-flipped'),v.photoFrame);
    const result=a?{...a,key:areaKey(j)}:null;
    if(JSON.stringify(result)!==JSON.stringify(j.autoPrintArea||null)){
      j.autoPrintArea=result;if(save)persist();
    }
  }
  document.querySelectorAll('[data-area-reference]').forEach(el=>el.textContent=areaReference(j));
  document.querySelectorAll('[data-area-position]').forEach(el=>el.textContent=areaPosition(j));
}
function productStrip(){const j=job(),sample=activeVariants(j).find(v=>v.id===j.selectedVariant)||activeVariants(j)[0]||PRODUCT.variants[0];return `<div class="product-strip"><img class="${printSide(j)==='standard'?'pen-photo-flipped':''}" data-sticker-photo="${e(sample?.id||'')}" src="${sample?jobPhoto(sample):relFile('assets/pen-sky.webp')}" alt="Product preview"><div class="prod-identity"><strong>${e(PRODUCT.brand)}</strong><span>รุ่น : ${e(productDisplayName(PRODUCT))}</span></div><div><small>พื้นที่พิมพ์ (Print Area)</small><strong data-area-reference>${e(areaReference(j))}</strong><span data-area-position>${e(areaPosition(j))}</span></div><div><small>ความยาวด้าม</small><strong>${PRODUCT.previewOnly&&!PRODUCT.lengthSource?'รอยืนยันขนาด':PRODUCT.lengthMm+' mm'}</strong></div><div><small>กระบวนการพิมพ์</small><strong>${e(productionMethod(job()))}</strong><span>${e(printInkSummary(job()).label)}</span></div></div>`;}
function pen(v,small=false,side=printSide(job())){
  const j=job(),selected=side===printSide(j);
  const frame=position(j).safe,overlay=penOverlayFrame(frame,PRODUCT.lengthMm,j);
  const showArtwork=selected&&['barrel','barrel-standard'].includes(frame.locationId);
  const interactive=showArtwork&&!small&&view==='editor'&&step===3&&studioMode==='product';
  const label=PRINT_SIDE_OPTIONS.find(option=>option.value===side).label;
  return `<div class="pen-preview ${small?'mini':''}" role="img" aria-label="${e(label)} · สี ${e(v.name)}">
    ${croppedPenImage(v,j,side)}
    ${showArtwork?`<div class="pen-placement-frame" style="width:${overlay.widthPct}%;aspect-ratio:${overlay.aspect};--placement-x:${overlay.shiftXPct}%;--placement-y:${overlay.shiftYPct}%;--safe-top:${frame.y/frame.outerHeight*100}%;--safe-bottom:${frame.margins.bottom/frame.outerHeight*100}%;--safe-left:${frame.x/frame.outerWidth*100}%;--safe-right:${frame.margins.right/frame.outerWidth*100}%" ${interactive?'data-drag-area="pen" title="ลาก Artwork อิสระทั้งแนวนอนและแนวตั้ง"':''}><img class="pen-mark" src="${svgDataUri(artworkSvg(j,v.id))}" alt="Artwork" draggable="false"></div>`:''}
  </div>`;
}
function actualArtwork(vId,{compact=false}={}){
  const j=job(),p=position(j),f=p.safe;
  return `<div class="actual-art-card"><div class="section-mini">พื้นที่งานพิมพ์ <span>หน่วยมิลลิเมตร</span></div>
  <div class="measure-width"><span></span><b>${f.outerWidth} มม.</b><span></span></div>
  ${compact?`<div class="area-scale">${scaleRuler(f.outerWidth,5,'ไม้บรรทัดพื้นที่พิมพ์')}</div>`:''}
  <div class="artboard-frame" data-light-artwork="${artworkNeedsContrast(j,vId)}" data-drag-area="1" title="ลากเพื่อเลื่อนแบบในกรอบปลอดภัย" style="aspect-ratio:${f.outerWidth}/${f.outerHeight}">
    <img id="artboard-image" src="${svgDataUri(artworkSvg(j,vId,-1,{guides:true}))}" alt="ภาพตัวอย่างพื้นที่พิมพ์และกรอบปลอดภัย" draggable="false">
  </div>
  <div class="measure-bottom"><span>กรอบนอกสูง ${f.outerHeight} มม.</span><strong data-composition-size>${p.width.toFixed(2)} × ${p.height.toFixed(2)} มม.</strong></div>
  ${compact?'':frameSummary(j)}
  <p class="tiny-info">เส้นประสีน้ำเงินคือกรอบปลอดภัย · ภาพบนจอไม่ใช่ขนาดจริง 1:1</p></div>`;
}
function allPens(){const a=activeVariants(job());return `<div class="pens-list">${a.length?a.map(v=>`<button class="pen-list-item ${job().selectedVariant===v.id?'focused':''}" data-action="focus-variant" data-variant="${v.id}">${pen(v)}<span>${e(variantDisplayName(v))} · ${e(currentInkNames(v))}</span></button>`).join(''):'<div class="empty-state">ยังไม่ได้เลือกสีด้าม</div>'}</div>`;}
function photoPanel(){const j=job(),a=activeVariants(j),focused=a.find(v=>v.id===j.selectedVariant)||a[0]||PRODUCT.variants[0];return `<section class="preview-card panel"><div class="preview-toolbar"><div class="tab-group"><button class="${previewMode==='all'?'on':''}" data-action="preview-mode" data-value="all">${icon('dashboard',16)} ตัวอย่างรวม (${a.length} สี)</button><button class="${previewMode==='single'?'on':''}" data-action="preview-mode" data-value="single">${icon('bag',16)} ดูทีละสี</button><button class="${previewMode==='actual'?'on':''}" data-action="preview-mode" data-value="actual">${icon('ruler',16)} พื้นที่พิมพ์ (1:1)</button></div><div class="zoom-tools"><button data-action="zoom-minus" aria-label="Zoom out">−</button><span>${zoom}%</span><button data-action="zoom-plus" aria-label="Zoom in">+</button></div></div><div class="preview-body ${previewMode}"><div class="product-stage">${previewMode==='all'?allPens():previewMode==='single'?`<div class="single-pen">${pen(focused)}<p>สีด้าม: ${e(focused.name)} / ${isEngraving(j)?'Engraving · ไม่ใช้หมึก':'สีสกรีน: '+e(currentInkNames(focused))}</p></div>`:`<div class="actual-large">${actualArtwork(focused.id)}</div>`}</div><div class="technical-rail">${previewMode==='actual'?`<div class="tech-note"><b>Drag to Position</b><p>สามารถลากตำแหน่งโลโก้ภายใน Print Area ได้</p></div>`:actualArtwork(focused.id)}<div class="art-data"><h4>ข้อมูล Artwork</h4><div><span>ขนาดแบบ (กว้าง × สูง)</span><b>${position(j).width.toFixed(2)} × ${position(j).height.toFixed(2)} mm</b></div>${isEngraving(j)?'<div><span>เทคนิคการผลิต</span><b>Engraving</b></div>':`<div><span>จำนวนสีสกรีน</span><b>${e(printInkSummary(j).label)}</b></div><div><span>สีสกรีน (${e(focused.en)})</span><span class="ink-dots">${variantInks(j,focused.id).map(x=>`<i style="background:${ink(x).hex}" title="${e(ink(x).name)}"></i>`).join('')}</span></div>`}<div class="good-status">${icon('check',17)} จัดวางอยู่ในกรอบ ไม่ใช่ผลอนุมัติผลิต</div></div></div></div>${stickerStatus(j)}</section>`;}
function variantRow(v){const j=job(),p=j.variants[v.id],enabled=p.enabled,inks=isEngraving(j)?[]:variantInks(j,v.id),isCustom=!isEngraving(j)&&!j.sameInk;return `<div class="variant-row ${enabled?'':'off'}"><label class="variant-name"><input type="checkbox" data-variant-toggle="${v.id}" ${enabled?'checked':''}/><span class="swatch" style="background:${v.swatch}"></span><span>${e(variantDisplayName(v))} <small>(${e(v.en)})</small></span></label><div class="variant-inks">${inks.map(id=>`<span class="mini-ink" title="${e(ink(id).name)}" style="background:${ink(id).hex}"></span>`).join('')}<span class="ink-caption">${isEngraving(j)?'ไม่ใช้หมึก':e(inks.map(x=>ink(x).short).join(' / '))}</span>${isCustom?`<button class="mini-edit" data-action="edit-variant" data-variant="${v.id}">แก้ไข</button>`:''}</div><input type="number" min="0" max="999999" step="1" data-qty="${v.id}" value="${Number(p.qty)||0}" ${!enabled?'disabled':''} aria-label="จำนวน ${e(variantDisplayName(v))}"/></div>${j.editingVariant===v.id&&isCustom?`<div class="variant-custom-config">${Array.from({length:j.inkCount},(_,i)=>inkSlot(j,i,v.id)).join('')}</div>`:''}`;}
function variantsPanel(){const j=job(),a=activeVariants(j),qty=a.reduce((s,v)=>s+(Number(j.variants[v.id].qty)||0),0);return `<section class="variant-card panel"><div class="card-title-row"><h3 id="variants-heading" tabindex="-1">สรุปสีและจำนวนสั่งผลิต <span>(Colour Variants)</span></h3>${pill(`เลือก ${a.length} สีด้าม`,'blue')}</div>${isEngraving(j)?'<p class="inline-help">Engraving ไม่ใช้หมึก เลือกเฉพาะสีด้ามและจำนวน</p>':`<div class="mode-options"><label class="mode-choice ${j.sameInk?'chosen':''}"><input type="radio" name="inkmode" value="same" ${j.sameInk?'checked':''}/><div><b>ใช้ Artwork / สีสกรีนเดียวกัน</b><small>แชร์ขนาด ตำแหน่ง และสีหมึก</small></div></label><label class="mode-choice ${!j.sameInk?'chosen':''}"><input type="radio" name="inkmode" value="custom" ${!j.sameInk?'checked':''}/><div><b>กำหนดสีสกรีนแต่ละด้าม</b><small>เปลี่ยนเฉด Ink ต่อสีด้าม</small></div></label></div><div class="ink-settings"><div class="inline-head"><b>จำนวนหมึกที่ตั้งไว้</b><div class="segments">${[1,2].map(n=>`<button data-action="ink-count" data-count="${n}" class="${n===j.inkCount?'active':''}">${n} สี</button>`).join('')}</div></div>${j.sameInk?`<div class="shared-ink-list">${Array.from({length:j.inkCount},(_,i)=>inkSlot(j,i)).join('')}</div>`:`<p class="inline-help">กด “แก้ไข” ในรายการสีด้ามเพื่อกำหนดสีหมึก 1–${j.inkCount} รายการสำหรับแต่ละสี</p>`}${inkMappingControls(j,j.selectedVariant||a[0]?.id)}<p class="ink-count-status" data-ready="${printInkSummary(j).kind==='matched'}"><strong>${e(printInkSummary(j).label)}</strong> · ${e(printInkSummary(j).detail)}</p></div>`}<div class="variant-header"><span><label><input type="checkbox" id="select-all-variants" ${a.length===PRODUCT.variants.length?'checked':''}> สีด้าม (Barrel)</label></span><span>${isEngraving(j)?'เทคนิคการผลิต':'สีสกรีน (Ink)'}</span><span>จำนวน</span></div><div class="variants-scroll">${PRODUCT.variants.map(variantRow).join('')}</div><div class="variant-total"><span>รวมจำนวน</span><strong>${qty.toLocaleString('en-US')} ด้าม</strong></div><div class="small-footnote">สีตัวสินค้าเป็นภาพจำลองสำหรับทดสอบ UX ไม่ใช่รหัสสี SKU ที่ยืนยัน</div></section>`;}
function reviewSheetThumbnail(j){
  const selected=activeVariants(j),layout=position(j),focus=selected.find(v=>v.id===j.selectedVariant)||selected[0];
  const field=(label,value)=>`<div><b>${e(label)}</b><span>${e(value||'')}</span></div>`;
  const plan=selected.length?artworkSheetPlan(j):null;
  if(!selected.length)return '<div class="empty-state">เลือกสีด้ามปากกาเพื่อดูตัวอย่างเอกสาร</div>';
  return `<div class="sheet-preview" data-sheet-preview>
  <canvas hidden role="img" aria-label="ตัวอย่าง Artwork สัดส่วน A4"></canvas>
  <div class="review-sheet-mini" aria-label="ตัวอย่างโครงเอกสาร Artwork">
    <div class="review-sheet-head"><div>${plan.brand?brandLogoSmall(plan.brand):`<b>${e(plan.brandName)}</b>`}</div><strong>ARTWORK FOR ${e(String(PRODUCT.printProcess).toUpperCase())}</strong></div>
    <div class="review-sheet-fields">${field('Customer Name :',j.customer)}${field('Representative :',j.representative)}${field('P.O.#',j.po)}${field('EXT.#',j.ext)}${field('Size :',layout.width?layout.width.toFixed(2)+' × '+layout.height.toFixed(2)+' mm':'—')}${field('Sticker :',stickerHandlingLabel(j))}<div class="review-sheet-product">${field('Product :',plan.product)}<div class="review-product-codes">${plan.productLines.map(line=>`<small>${e(line)}</small>`).join('')}</div></div></div>
    <div class="review-sheet-colour"><b>${isEngraving(j)?'Production Method :':'Colour Process :'}</b><span>${isEngraving(j)?'Engraving · No ink':e(PRODUCT.printProcess)+' · '+e(printInkSummary(j).label)}</span>${(plan?.inkGroups||[]).map(g=>`<span>${plan.inkGroups.length>1?e(g.colors.join(', '))+': ':''}${g.inks.map(c=>`<i style="background:${e(c.hex)}"></i>${e(c.short)}`).join(' ')}</span>`).join('')}</div>
    <div class="review-sheet-actual" data-light-artwork="${artworkNeedsContrast(j,focus?.id)}"><b>${(PRODUCT.previewOnly||hasFreePlacement(j)||validPrintArea(j.printAreaOverride,PRODUCT))?'ขนาดอ้างอิงสำหรับจัดวาง':'Actual Size 1:1'}</b><div>${focus&&layout.parts.length?`<img src="${svgDataUri(artworkSvg(j,focus.id))}" alt="Artwork"><small>${layout.width.toFixed(2)} × ${layout.height.toFixed(2)} mm</small>`:'—'}</div></div>
    <div class="review-sheet-pens">${selected.map(v=>`<div>${pen(v,true)}<small>${e(variantDisplayName(v))}</small></div>`).join('')}</div>
  </div></div>`;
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
  const j=job();
  return `<section class="template-preview panel" aria-label="Artwork Document Preview">
    <div class="template-header">
      <span><strong>ตัวอย่างเอกสาร</strong><small>Artwork Document Preview</small></span>
      <span class="preview-only-badge">${icon('eye',14)} Preview only</span>
    </div>
    ${reviewSheetThumbnail(j)}
    ${documentBrandHint(j)}
    <p class="preview-print-note">Preview เท่านั้น · ตรวจ PDF 100% ก่อนผลิต</p>
  </section>`;
}
function artworkPreviewDialog(){
  const j=job();
  return `<div class="artwork-preview-overlay" data-artwork-preview-overlay>
    <button type="button" class="artwork-preview-backdrop" data-action="close-preview" aria-label="ปิด Preview"></button>
    <section class="artwork-preview-dialog" role="dialog" aria-modal="true" aria-labelledby="artwork-preview-title">
      <header class="artwork-preview-dialog-head">
        <div><small>LIVE ARTWORK PREVIEW</small><h2 id="artwork-preview-title">ดูตัวอย่างเอกสาร</h2></div>
        <button type="button" class="artwork-preview-close" data-action="close-preview" aria-label="ปิดหน้าต่าง Preview">${icon('x',20)}</button>
      </header>
      <div class="artwork-preview-dialog-body">
        <div class="artwork-preview-paper">${reviewSheetThumbnail(j)}</div>
        <aside class="artwork-preview-summary">
          <span class="preview-only-badge">${icon('eye',15)} PREVIEW ONLY</span>
          <h3>${e(j.customer||'ยังไม่ระบุชื่อลูกค้า')}</h3>
          <p>${e(productDisplayName(PRODUCT))} · Rev. ${e(j.revision)}</p>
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
function departmentOptions(j,draft,entries){
  const current=String(j.departmentCode??'').trim();
  const options=[{value:'',label:'เลือกรหัสแผนก'}];
  for(const [code,name] of entries)options.push({value:code,label:code+' - '+name});
  if(current&&!entries.has(current))options.push({value:current,label:current+' - '+(j.departmentName||'รหัสจากงานเดิม')});
  options.push({value:OTHER_DEPARTMENT,label:'Other / อื่น ๆ'});
  return options.map(({value,label})=>`<option value="${e(value)}"${value===(draft?OTHER_DEPARTMENT:current)?' selected':''}>${e(label)}</option>`).join('');
}
function departmentField(j){
  const draft=departmentDrafts.get(j);
  const entries=departmentCodes(addedDepartments);
  return `<div class="department-field">
    <label for="department-code"><span>รหัสแผนก (Department Code)</span>
      <select id="department-code" data-department-code>${departmentOptions(j,draft,entries)}</select>
    </label>
    <div class="department-other" data-department-other${draft?'':' hidden'}>
      <label for="department-other-code"><span>รหัสใหม่</span><input id="department-other-code" data-department-input="code" inputmode="numeric" maxlength="7" autocomplete="off" value="${e(draft?.code)}" aria-describedby="department-other-help"></label>
      <label for="department-other-name"><span>ชื่อแผนก</span><input id="department-other-name" data-department-input="name" maxlength="160" autocomplete="off" value="${e(draft?.name)}" aria-describedby="department-other-help"></label>
      <small id="department-other-help" aria-live="polite">กรอกทั้งสองช่อง แล้วกด Enter หรือออกจากช่องเพื่อบันทึก</small>
    </div>
  </div>`;
}
function completeOtherDepartment(j,explicit=false){
  const draft=departmentDrafts.get(j);
  if(!draft||(!draft.code.trim()&&!draft.name.trim()))return true;
  const hint=document.getElementById('department-other-help');
  const entry=normalizeDepartment(draft.code,draft.name);
  if(!entry){
    if(hint)hint.textContent='กรุณากรอกรหัสแผนก 7 หลักและชื่อแผนกให้ครบ';
    return false;
  }
  const [code,name]=entry;
  const entries=departmentCodes(addedDepartments);
  const existing=entries.get(code);
  if(existing&&existing!==name){
    if(hint)hint.textContent='รหัสนี้มีอยู่แล้ว กรุณาเลือก '+code+' · '+existing+' จากรายการ';
    return false;
  }
  const priorCode=j.departmentCode,priorName=j.departmentName,priorModified=j.modifiedAt;
  if(!existing)addedDepartments.set(code,name);
  j.departmentCode=code;j.departmentName=name;j.modifiedAt=new Date().toISOString();
  if(!persist()){
    if(!existing)addedDepartments.delete(code);
    j.departmentCode=priorCode;j.departmentName=priorName;j.modifiedAt=priorModified;
    if(hint)hint.textContent='บันทึกรหัสแผนกไม่ได้ กรุณาลองอีกครั้ง';
    return false;
  }
  departmentDrafts.delete(j);
  const picker=document.getElementById('department-code');
  if(picker)picker.innerHTML=departmentOptions(j,null,departmentCodes(addedDepartments));
  const panel=document.querySelector('[data-department-other]');
  if(panel)panel.hidden=true;
  if(explicit)picker?.focus();
  notify(existing?'เลือกรหัสแผนก '+code+' แล้ว':'เพิ่มรหัสแผนก '+code+' ลงในรายการแล้ว');
  return true;
}

function productColourGallery(j){
  const selected=activeVariants(j),all=PRODUCT.variants;
  return `<section class="product-colour-gallery" aria-labelledby="product-colour-title">
    <div class="product-colour-heading"><h4 id="product-colour-title">ภาพตัวอย่างสีด้าม · ${PRODUCT.lengthMm} mm${PRODUCT.previewOnly&&!PRODUCT.lengthSource?' (อ้างอิง)':''}</h4><span>${selected.length} / ${all.length} สีที่เลือก</span></div>
    <div class="product-colour-grid">
      ${all.map(v=>`<figure class="product-colour-tile${j.variants?.[v.id]?.enabled?' is-selected':''}">
        ${croppedPenImage(v,j,printSide(j),v.name)}
        <figcaption>${e(variantDisplayName(v))}${v.sourceCode&&!v.sku?'<small>รอยืนยันรหัส</small>':''}</figcaption>
      </figure>`).join('')}
    </div>
    <div class="product-colour-checks" role="group" aria-labelledby="product-colour-check-title">
      <h4 id="product-colour-check-title">เลือกสีด้ามสำหรับงานนี้</h4>
      <label class="product-colour-all"><input type="checkbox" id="select-all-variants" ${selected.length===all.length?'checked':''}> เลือกทั้งหมด</label>
      <div class="product-colour-check-grid">${all.map(v=>`<label><input type="checkbox" data-variant-toggle="${e(v.id)}" ${j.variants?.[v.id]?.enabled?'checked':''}><span class="swatch" style="background:${/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v.swatch)?v.swatch:'#8ca0b5'}"></span><span class="product-variant-label">${e(variantDisplayName(v))}</span></label>`).join('')}</div>
    </div>
  </section>`;
}

function printAreaControls(j,product=PRODUCT){
  const f=position(j).safe,manual=validPrintArea(j.printAreaOverride,product);
  return `<div class="product-spec-item product-print-area"><dt>${icon('ruler',19)}<span>พื้นที่พิมพ์ (mm)</span></dt><dd>
    <div class="auto-area-readout"><b data-area-reference>${e(areaReference(j))}</b><small data-area-position>${e(areaPosition(j))}</small></div>
    <small>กำหนดกรอบอ้างอิงเอง (ไม่เปลี่ยนตำแหน่งบนด้าม)</small>
    <div class="print-area-inputs"><label>กว้าง<input type="number" data-print-area-width min="1" max="${Math.min(500,product.lengthMm)}" step="0.1" value="${f.outerWidth}"></label><label>สูง<input type="number" data-print-area-height min="1" max="50" step="0.1" value="${f.outerHeight}"></label></div>
    <div class="print-area-actions"><button type="button" class="outline-btn small" data-action="save-print-area">ใช้ขนาดนี้</button>${manual?'<button type="button" class="text-link" data-action="reset-print-area">คืนค่า Master</button>':''}</div>
    <small>${manual?'ขนาดที่ระบุ · กรอบ Artwork':f.verified?'ขนาด Master ที่ยืนยันแล้ว':'รอยืนยันพื้นที่พิมพ์ · ค่าอ้างอิงกลางด้าม'}</small></dd></div>`;
}
function productStep(){
  const j=job(),catalog=productCatalog(),brandName=pendingBrand||PRODUCT.brand;
  const byBrand=catalog.filter(p=>p.brand===brandName);
  const selected=byBrand.some(p=>p.id===j.productId)?PRODUCT:null;
  const modelOptions=byBrand.map(p=>{
    const label=productDisplayName(p);
    return `<option value="${e(p.id)}"${p.id===selected?.id?' selected':''}>${e(label)}</option>`;
  }).join('');
  const orderField=(name,label,placeholder)=>`<label><span>${label}</span><input data-field="${name}" value="${e(j[name])}" placeholder="${placeholder}"/></label>`;
  const method=productionMethod(j), engraving=method==='Engraving', verified=!engraving&&selected?.verified;
  return `<section class="form-page panel order-product-page"><div class="form-heading"><div class="round-icon">${icon('bag',22)}</div><div><h2>ข้อมูลสินค้าและคำสั่งงาน</h2><p>เลือกแบรนด์และรุ่นจาก Product Master และระบุรายละเอียดใบสั่งงาน</p></div></div>
  <div class="order-product-layout">
    <div class="order-product-left">
    <section class="order-product-card order-information" aria-labelledby="order-information-title">
      <h3 id="order-information-title">ข้อมูลคำสั่งงาน (Order Information)</h3>
      <div class="order-product-fields">
        ${orderField('customer','ชื่อลูกค้า / บริษัท (Customer Name)','พิมพ์ชื่อลูกค้า หรือชื่อบริษัท')}
        ${orderField('representative','ผู้ขอใช้บริการ (Representative)','ระบุชื่อผู้ขอใช้บริการ')}
        ${departmentField(j)}
        <div class="order-reference-fields">
          ${orderField('po','เลขที่ใบสั่งซื้อ (P.O. Number)','PO / เลขที่ใบสั่งซื้อ')}
          ${orderField('ext','เลขอ้างอิง (EXT. / Reference)','Reference')}
        </div>
      </div>
      ${!demoWorkspace&&trackerEndpoint(TEAM_TRACKER_ENDPOINT)?'<p class="small-footnote">เมื่อกดบันทึกร่าง ระบบส่งเฉพาะเลขงาน รุ่นสินค้า และชื่อ Representative เข้าทะเบียนทีม ไม่ส่งชื่อลูกค้าหรือไฟล์</p>':''}
    </section>
      <section class="order-product-card product-spec-card" aria-labelledby="product-spec-title">
        <h4 id="product-spec-title">ข้อมูลสเปกสินค้า (Auto-filled)</h4>
        ${selected?`<dl class="product-spec-grid">
          ${printAreaControls(j,selected)}
          ${`<div class="product-spec-item product-length"><dt>${icon('pen',19)}<label for="product-length-mm">ความยาวปากกา (mm)</label></dt><dd><input id="product-length-mm" data-product-length type="number" inputmode="decimal" min="1" max="500" step="0.1" placeholder="ระบุขนาดจริง" value="${selected.previewOnly&&!selected.lengthSource?'':e(selected.lengthMm)}"><button type="button" class="outline-btn product-length-save" data-action="save-product-length">จำขนาด</button><small data-product-length-note>${selected.lengthSource==='manual'?'ขนาดที่ระบุ · จำไว้ตามรุ่นในเบราว์เซอร์':selected.previewOnly?'รอยืนยันขนาดจริง':'ค่าจาก Product Master'}</small></dd></div>`}
          <div class="product-spec-item product-print-side"><dt>${icon('pen',19)}<span>ตำแหน่งบนตัวด้าม</span></dt><dd>${sideChooser(j)}</dd></div>
          <div class="product-spec-item product-sticker"><dt>${icon('sticker',19)}<label for="sticker-handling">ฉลากสินค้า (Sticker)</label></dt><dd>${select(STICKER_HANDLING_OPTIONS,stickerHandling(j),'id="sticker-handling" data-sticker-handling="1"')}</dd></div>
        </dl>${stickerStatus(j)}${engraving||verified||selected.previewOnly?`<p class="product-spec-status ${verified?'spec-verified':'spec-review'}">${icon(verified?'check':'alert',18)}<span>${selected.previewOnly?'ขนาดอ้างอิงจากการจัดวาง · ส่งออกได้ทันที':engraving?'Engraving: ขนาดตัวอย่างเท่านั้น ต้องให้โรงงานยืนยันสเปก':'ยืนยันสเปกแล้ว'}</span></p>`:''}`
        :byBrand.length?'<p class="product-spec-empty">เลือกรุ่นเพื่อดูสเปกสินค้า</p>':`<p class="product-spec-empty">แบรนด์นี้ยังไม่มี Product Master กรุณาเพิ่มที่หน้าคลังสินค้า / Admin ก่อน</p><button type="button" class="outline-btn" data-action="go-view" data-view="library">ไปเพิ่มสินค้า</button>`}
      </section>
    </div>
    <section class="order-product-card product-master" aria-labelledby="product-master-title">
      <div class="product-master-heading">
        <h3 id="product-master-title">ข้อมูลสินค้า (Product Master)</h3>
      </div>
      <div class="artwork-method-row">${artworkMethodPicker(j)}${engraving&&selected?'<button type="button" class="text-link" data-action="open-roster">จัดรายชื่อ Engraving</button>':''}</div>
      <div class="order-product-fields">
        <label><span>แบรนด์สินค้า (Brand)</span>${select(CATALOG_BRANDS.map(b=>({value:b.name,label:b.name})),brandName,'data-product-brand="1"')}</label>
        <label><span>รุ่นปากกา (Model)</span><select data-product="1"${byBrand.length?'':' disabled'}><option value="" disabled${!selected?' selected':''}>${byBrand.length?'เลือกรุ่นปากกา':'ยังไม่มีสินค้าในแบรนด์นี้'}</option>${modelOptions}</select></label>
      </div>
      ${selected?productColourGallery(j):'<p class="product-spec-empty product-colour-empty">เลือกรุ่นเพื่อดูภาพและสีสินค้า</p>'}

    </section>
  </div></section>`;
}

function textEditorControls(j){
  const t=j.textArtwork||{};
  const tracking=Math.max(0,Math.min(.35,Number(t.trackingEm)||0));
  const family=t.family||'Prompt';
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
      ${artworkFontMenu(family,{weight})}
      <label>น้ำหนัก${select([{value:'400',label:'ปกติ'},{value:'500',label:'กลาง'},{value:'700',label:'หนา'}],weight,'data-font-weight="1"'+(localArtworkFont(family)?' disabled':''))}</label>
    </div>
    <label>ช่องไฟตัวอักษร (%)<input type="number" min="0" max="35" step="1" data-tracking value="${Math.round(tracking*100)}"></label>
    <div class="font-sample" data-light-artwork="${artworkNeedsContrast(j,j.selectedVariant)}" style="color:${isEngraving(j)?'#505a67':ink(variantInks(j,j.selectedVariant)[sourceInkSlot(j,'text',null,j.logo)]).hex};font-family:${artworkFontCss(family)};font-weight:${localArtworkFont(family)?400:weight};letter-spacing:${tracking}em">${fontSample(t,j.logo)}</div>
    <p class="small-footnote" data-outline-status role="status">${e(textOutlineStatus(j))}</p>
    <button type="button" class="outline-btn full" data-action="apply-catalog-font"${t.customFont||outlineStates.get(j)?.retry?'':' hidden'}>${icon('pen',16)} ใช้ฟอนต์ที่เลือกกับแบบ</button>
    <input id="outline-font-file" type="file" accept=".ttf,.otf,font/ttf,font/otf" hidden>
    <button type="button" class="text-link" data-action="outline-font">เพิ่มฟอนต์ TTF / OTF จากเครื่อง</button>
  </div>`;
}
function fontSample(spec,asset){
  const local=localArtworkFont(spec?.family);
  if(local){
    const outline=asset?.sourceType==='text'&&asset.vector&&asset.text===printableText(spec);
    const preview=outline?outlinedFontPreview(asset):local.preview;
    if(preview)return `<img class="art-local-font-sample" src="${e(preview)}" alt="${e(outline?asset.text:local.label)}">`;
  }
  const rows=printableRows(spec);
  return rows.length?rows.map(row=>`<span style="display:block;font-size:${row.size}%">${e(row.text)||'&nbsp;'}</span>`).join(''):'ตัวอย่างข้อความ';
}
function studioIdentity(j){
  const customer=j.customer?.trim();
  return `<section class="studio-identity" aria-label="ข้อมูลงาน">
    <div class="studio-identity-main">
      <div class="studio-kicker">SCCUSTOM / PRINT STUDIO</div>
      <h1 id="studio-heading" tabindex="-1">จัดแบบพิมพ์</h1>
      <p>${e(customer||'ยังไม่ระบุชื่อลูกค้า')} <span aria-hidden="true">·</span> ${e(j.id)} <span aria-hidden="true">·</span> ${e(productDisplayName(PRODUCT))}</p>
    </div>
    <div class="studio-identity-meta">
      <div class="studio-save"><span class="studio-save-state" data-studio-save>${studioSaveLabel()}</span>
        <button type="button" class="outline-btn" data-action="save">${icon('save',17)} บันทึกร่าง</button></div>
    </div>
  </section>`;
}
function studioSaveLabel(){return localSaveState==='saved'?'บันทึกในเครื่องแล้ว':localSaveState==='failed'?'บันทึกในเครื่องไม่สำเร็จ':'ยังไม่ได้บันทึก';}
function studioSetup(j){
  return `<section class="panel studio-setup" aria-labelledby="studio-setup-title">
    <h2 id="studio-setup-title">ตั้งค่างาน</h2>
    <div class="studio-segment">${sideChooser(j,{preview:true})}</div>
    <div class="studio-segment">
      <div class="studio-field-heading"><h3>รุ่นปากกา</h3><button class="text-link" data-action="goto-step" data-step="1">เปลี่ยนรุ่น</button></div>
      <strong>${e(productDisplayName(PRODUCT))}</strong><p class="small-footnote">${e(PRODUCT.type)} · ${e(PRODUCT.printProcess)}</p>
    </div>
    <div class="studio-segment studio-area-edit"><dl>${printAreaControls(j)}</dl></div>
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
      <div class="physical-artwork" data-light-artwork="${artworkNeedsContrast(j,focused.id)}" style="width:${w}px;height:${h}px"><img id="physical-artboard-image" src="${svgDataUri(artworkSvg(j,focused.id))}" alt="Artwork ในพื้นที่พิมพ์ ขนาดตามการสอบเทียบหน้าจอ"></div>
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
function penChecks(j,variant,photo=null){
  const layout=position(j),colors=isEngraving(j)?[]:variantInks(j,variant.id).map(id=>ink(id)).filter(c=>c.key).map(c=>c.hex);
  return penQuality(layout,{inkColors:colors,background:sampleBarrel(photo,penOverlayFrame(layout.safe,PRODUCT.lengthMm).widthPct,artworkCentre(layout,j),PRODUCT.lengthMm,printSide(j)==='standard'),engraving:isEngraving(j),photoArea:j.autoPrintArea?.key===areaKey(j)?j.autoPrintArea:null});
}
function refreshPenQuality(){
  const panel=document.querySelector('[data-quality-scope="pen"]');if(!panel)return;
  const j=job(),variant=activeVariants(j).find(v=>v.id===j.selectedVariant)||activeVariants(j)[0]||PRODUCT.variants[0];
  const photo=document.querySelector('.pen-side-figure[data-pen-side="'+printSide(j)+'"] .pen-photo');
  updateQualityPanel(panel,penChecks(j,variant,photo));
}
function studioBarrelPicker(j,focused){
  const variants=activeVariants(j);
  const swatch=v=>/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.swatch)?v.swatch:'#8ca0b5';
  return `<div class="studio-barrel-picker">
    <div class="studio-barrel-label"><strong>สีด้ามสำหรับ Preview</strong><button type="button" class="text-link" data-action="goto-step" data-step="1">จัดการสีด้าม</button></div>
    ${variants.length?`<div class="studio-barrel-options" role="group" aria-label="เลือกสีด้ามในภาพตัวอย่าง">
      ${variants.map(v=>`<button type="button" data-action="studio-variant" data-variant="${e(v.id)}" aria-label="${e(v.name)}" aria-pressed="${v.id===focused.id}" title="${e(variantDisplayName(v))}"><span class="swatch" style="background:${swatch(v)}"></span><span>${e(v.name)}</span></button>`).join('')}
    </div>`:'<p class="small-footnote">ยังไม่เลือกสีด้าม · ภาพที่เห็นเป็นตัวอย่างเท่านั้น</p>'}
    ${variants.length?'<small>สลับภาพตัวอย่างโดยไม่เปลี่ยนรายการสั่งผลิต</small>':''}
  </div>`;
}
function studioPreview(j,focused){
  const f=position(j).safe,z=studioMode==='area',physical=studioMode==='physical';
  const sample=j.logo?.sourceType==='demo';
  return `<section class="panel studio-preview" aria-labelledby="studio-preview-title">
    <div class="studio-preview-header">
      <div><h2 id="studio-preview-title">ดูชิ้นงาน</h2><p>${e(productDisplayName(PRODUCT))} · ${e(focused.name)}</p></div>
      <div class="studio-preview-toggle" role="group" aria-label="มุมมองภาพตัวอย่าง">
        <button type="button" data-action="studio-view" data-value="product" aria-pressed="${!z&&!physical}">${icon('pen',16)} ดูบนด้าม</button>
        <button type="button" data-action="studio-view" data-value="area" aria-pressed="${z}">${icon('ruler',16)} ขยายพื้นที่พิมพ์</button>
        <button type="button" data-action="studio-view" data-value="physical" aria-pressed="${physical}">${icon('ruler',16)} ตรวจ 1:1</button>
      </div>
    </div>
    ${studioBarrelPicker(j,focused)}
    ${qualityPanel(penChecks(j,focused))}
    ${physical?physicalScale(j,focused):z?`<div class="studio-canvas studio-canvas-area">${actualArtwork(focused.id,{compact:true})}</div>`:
      `<div class="studio-canvas studio-canvas-product">
        <div class="studio-canvas-cap"><span>${e(['barrel','barrel-standard'].includes(f.locationId)?printSideLabel(j):f.locationLabel)}</span><span>${sample?'ภาพจำลอง · แบบตัวอย่าง':'ภาพจำลอง'} · ลาก Artwork ได้ทุกทิศทาง</span></div>
        <div class="auto-area-bar"><span>Auto Print Area</span><strong data-area-reference>${e(areaReference(j))}</strong><small data-area-position>${e(areaPosition(j))}</small></div>
        <div class="large-product studio-pen">${['barrel','barrel-standard'].includes(f.locationId)?printSideComparison(j,focused):`<div class="pen-scale-wrap">${scaleRuler(PRODUCT.lengthMm,20,'ไม้บรรทัดความยาวด้าม (ภาพขยาย)')}${pen(focused)}</div>`}</div>
      </div>`}
    <div class="studio-preview-caption">${PRODUCT.previewOnly?'ภาพและขนาดสำหรับจัดวาง · ปรับตามความยาวที่ระบุ':physical?'ตรวจเทียบหน้าจอเท่านั้น · ยืนยันขนาดจริงที่ไฟล์ PDF 100% ก่อนผลิต':z?'ลากแบบเพื่อเลื่อนภายในกรอบ หรือกรอกพิกัดในแถบปรับแบบ':f.locationId==='barrel-standard'?'ภาพจำลองพลิกด้าม · ตรวจตำแหน่งกับชิ้นงานจริงก่อนผลิต':f.locationId!=='barrel'?'ตำแหน่งนี้ยังไม่มีภาพจำลอง ให้ดูในมุมขยายพื้นที่พิมพ์':'ภาพบนด้ามใช้ดูตำแหน่งโดยประมาณ ไม่ใช่ขนาดจริง 1:1'}</div>${stickerStatus(j)}
  </section>`;
}
function inkMappingControls(j,variantId){
  const {groups,unassigned}=inkAssignmentStatus(j),raster=rasterLogoAsset(j);
  if(!groups.length&&!raster)return '';
  const inks=variantInks(j,variantId).map(ink),mode=rasterLogoMode(j,raster);
  const rasterControl=raster?`<label class="studio-ink-scope">สีโลโก้ที่อัปโหลด
    ${select([{value:'alpha',label:'ใช้สีหมึก · คงความโปร่งใส'},{value:'white',label:'ใช้สีหมึก · ตัดพื้นขาว'},{value:'original',label:'คงสีต้นฉบับ'}],mode,'data-raster-logo-mode aria-label="สีโลโก้ที่อัปโหลด"')}
    </label><p class="small-footnote">${mode==='white'?'เหมาะกับโลโก้เข้มบนพื้นขาว · ส่วนสีอ่อนอาจจาง':mode==='original'?'โลโก้แสดงสีตามต้นฉบับ · เลือกใช้สีหมึกเพื่อเปลี่ยนสี':'เปลี่ยนสีโลโก้ทั้งชิ้นตาม Ink ที่เลือก'}</p>`:'';
  return `<div class="source-ink-mapping"><strong>กำหนดสีที่จะสกรีน</strong>
    ${rasterControl}
    ${!raster&&groups.some(g=>g.kind==='logo')?'<p class="small-footnote">เลือก Ink สำหรับแต่ละสีต้นฉบับของ SVG</p>':''}
    ${groups.length?`<div class="source-ink-rows">${groups.map(g=>`<label class="source-ink-row"><span>${g.raster?'โลโก้ทั้งชิ้น':g.kind==='logo'?`<i style="background:${e(g.color)}"></i> โลโก้ ${e(g.color.toUpperCase())}`:'ข้อความที่พิมพ์'}</span><select data-source-ink="${e(g.key)}" aria-label="${e(g.raster?'กำหนดหมึกโลโก้ทั้งชิ้น':g.kind==='logo'?'กำหนดหมึกโลโก้ '+g.color:'กำหนดหมึกข้อความ')}"><option value="" ${g.slot===null?'selected':''}>ยังไม่กำหนด</option>${inks.map((c,i)=>`<option value="${i}" ${g.slot===i?'selected':''}>Ink ${i+1} · ${e(c.short)}</option>`).join('')}</select></label>`).join('')}</div>`:''}
    ${unassigned.length?`<p class="source-ink-warning" role="status">ยังไม่ได้กำหนด ${unassigned.length} ส่วน · เลือกหมึกให้ครบก่อนส่งผลิต</p>`:''}</div>`;
}
function studioInkSettings(j,focused){
  if(isEngraving(j))return '';
  const variants=activeVariants(j),variant=j.sameInk?'':focused.id,summary=printInkSummary(j);
  const source=artworkMode(j)==='both'?j.savedLogo:j.logo;
  const raster=artworkMode(j)!=='text'&&source&&source.data&&!source.vector;
  return `<div class="studio-segment studio-ink-settings" id="studio-ink-settings" tabindex="-1">
    <h3>สีสกรีน (Printing Ink)</h3>
    <div class="studio-ink-mobile-preview">
      ${variants.length?`<label>สีด้ามสำหรับ Preview ${select(variants.map(v=>({value:v.id,label:v.name})),focused.id,'data-focus-select aria-label="เลือกสีด้ามในภาพตัวอย่าง"')}</label>`:''}
      ${pen(focused,true)}
    </div>
    <label class="studio-ink-scope">ใช้สีสกรีนกับ
      ${select([{value:'same',label:'ทุกสีด้าม (สีสกรีนเดียวกัน)'},{value:'custom',label:'กำหนดสีสกรีนแต่ละด้าม'}],j.sameInk?'same':'custom','name="inkmode" aria-label="ใช้สีสกรีนกับ"')}
    </label>
    <div class="studio-ink-count"><strong>จำนวนหมึกที่ตั้งไว้</strong><div class="segments" role="group" aria-label="จำนวนหมึกที่ตั้งไว้">${[1,2].map(n=>`<button type="button" data-action="ink-count" data-count="${n}" class="${n===j.inkCount?'active':''}" aria-pressed="${n===j.inkCount}">${n} สี</button>`).join('')}</div></div>
    ${j.sameInk||variants.length?`<div class="studio-ink-slots">${!j.sameInk?`<p class="studio-ink-target"><span>สีด้ามที่กำลังปรับ:</span> <strong>${e(focused.name)}</strong></p>`:''}${Array.from({length:j.inkCount},(_,i)=>inkSlot(j,i,variant,true)).join('')}</div>`:'<p class="small-footnote">เลือกสีด้ามก่อนกำหนดหมึกแยกแต่ละด้าม</p>'}
    ${inkMappingControls(j,focused.id)}
    <p class="ink-count-status" data-ready="${summary.kind==='matched'}"><strong>${e(summary.label)}</strong> · ${e(summary.detail)}</p>
    ${raster?'<p class="small-footnote">AI / PNG / JPG / WebP ปรับสีโลโก้ทั้งชิ้นเพื่อดูแบบได้ · สำหรับแยกสีผลิตให้ใช้ SVG แบบ Outline</p>':''}
  </div>`;
}
function studioInspector(j,mode,focused){
  const source=mode==='both'?j.savedLogo:j.logo;
  const uploaded=source&&source.sourceType!=='demo';
  return `<section class="panel studio-inspector" aria-labelledby="studio-inspector-title">
    <h2 id="studio-inspector-title">ปรับแบบ</h2>
    <div class="studio-segment">
      <h3 id="artwork-mode-heading">สิ่งที่จะพิมพ์บนด้าม</h3>
      <div class="artwork-mode-picker">
        ${select([{value:'logo',label:'เฉพาะโลโก้ (อัปโหลดไฟล์ลูกค้า)'},{value:'text',label:'เฉพาะข้อความ'},{value:'both',label:'โลโก้ + ข้อความ'}],mode,'id="artwork-mode" class="artwork-mode-select" data-artwork-mode aria-labelledby="artwork-mode-heading"')}
        ${isEngraving(j)?'<button type="button" class="outline-btn artwork-roster-link" data-action="open-roster">รายชื่อ Engraving</button>':''}
      </div>
    </div>
    ${studioInkSettings(j,focused)}
    <div id="studio-content" class="studio-segment" tabindex="-1">
      <h3>องค์ประกอบบนด้าม</h3>
      ${mode!=='text'?`<button type="button" class="studio-logo-drop" data-action="trigger-logo" data-logo-drop aria-describedby="logo-drop-hint" ${logoUploadPending?'disabled aria-busy="true"':''}>
        <span class="logo-drop-icon">${icon(logoUploadPending?'upload':uploaded?'check':'upload',25)}</span>
        <span class="logo-drop-copy"><strong>${logoUploadPending?'กำลังอ่านไฟล์…':uploaded?'เปลี่ยนไฟล์โลโก้':'ลากไฟล์โลโก้มาวาง'}</strong><small>${uploaded?e(source.name):'หรือคลิกเลือกไฟล์'}</small></span>
        </button><input hidden type="file" id="logo-file" accept=".ai,.svg,image/svg+xml,application/postscript,application/pdf,image/png,image/jpeg,image/webp">
        <p id="logo-drop-hint" class="small-footnote logo-drop-hint">${uploaded&&source.vector?'SVG เวกเตอร์ · ':' SVG สำหรับผลิต · AI (PDF-compatible) / PNG/JPG/WebP สำหรับดูแบบ · '}สูงสุด 2.5 MB/ไฟล์</p>`:''}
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
      ${studioInspector(j,mode,focused)}
      ${studioSetup(j)}
    </div>
    <div class="studio-actionbar">
      <div class="studio-status" data-studio-status aria-live="polite">${studioStatusMarkup(j)}</div>
      <button type="button" class="outline-btn" data-action="prev-step">${icon('back',17)} ย้อนกลับ</button>
      <button type="button" class="primary-btn" data-action="studio-next">ถัดไป · สรุปสีและจำนวนสั่งผลิต ${icon('arrow',18)}</button>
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
    variants:'เลือกสีด้าม',artwork:'ใส่ Artwork ให้ครบ',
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
  const listed=issues.filter(i=>i.level==='block');
  return `<div class="review-grid"><section class="panel approval-panel">
    <h3 id="review-heading" tabindex="-1">ตรวจแบบก่อนส่ง</h3>
    ${isEngraving(j)?'<button type="button" class="outline-btn small" data-action="open-roster">ใบปรู๊ฟรายชื่อ Engraving</button>':''}
    <div class="review-metrics"><span>${icon('ruler',15)} ขนาดอาร์ตเวิร์ค ${p.parts.length?p.width.toFixed(2)+' × '+p.height.toFixed(2)+' mm':'—'}</span><span>${icon('pen',15)} ${a.length} สีด้าม</span></div>
  </section><section class="panel output-panel"><h3>Export</h3>
  <div class="output-actions draft-output export-card-grid" role="group" aria-label="ไฟล์ฉบับร่างสำหรับตรวจแบบ"><button type="button" class="action-card export-card export-card--draft-pdf" data-action="draft-export" data-format="pdf" aria-describedby="draft-export-status" aria-disabled="${draftExportBusy||!a.length}" ${a.length?'':'disabled'}><span class="export-icon-badge">${icon('file',21)}</span><span><b>Draft PDF</b><small>A4 · PDF</small></span>${icon('arrow',17)}</button><button type="button" class="action-card export-card export-card--draft-png" data-action="draft-export" data-format="png" aria-describedby="draft-export-status" aria-disabled="${draftExportBusy||!a.length}" ${a.length?'':'disabled'}><span class="export-icon-badge">${icon('image',21)}</span><span><b>Draft PNG</b><small>ภาพ PNG</small></span>${icon('arrow',17)}</button><button data-action="proof" ${ready?'':'disabled'} class="action-card export-card export-card--proof"><span class="export-icon-badge">${icon('file',24)}</span><span><b>Customer Proof PDF</b><small>A4 · PDF</small></span>${icon('arrow',17)}</button></div><p id="draft-export-status" class="draft-export-status" data-draft-export-status data-state="${draftExportBusy?'busy':draftExportStates.get(j)?.phase||'idle'}" role="status" aria-live="polite" aria-atomic="true">${e(draftExportMessage(j))}</p>
  <section class="production-options" aria-labelledby="production-heading">
    <h4 id="production-heading">ไฟล์ผลิตและการตรวจสอบสำหรับทีม</h4>
    ${listed.length?`<ul class="compact-checks">${listed.map(i=>`<li class="${i.level==='block'?'block':'warn'}" title="${e(i.text)}">${icon('alert',15)} <span>${e(compactIssue(i))}</span></li>`).join('')}</ul>`:''}
    <div class="output-actions export-card-grid"><button data-action="prod-pdf" ${ready?'':'disabled'} class="action-card export-card export-card--spec"><span class="export-icon-badge">${icon('file',24)}</span><span><b>Production Spec PDF</b><small>A4 · สเปกปัจจุบัน</small></span>${icon('arrow',17)}</button><button data-action="prod-svg" class="action-card export-card export-card--svg ${!ready?'disabled':''}" aria-disabled="${!ready}" ${ready?'':'disabled'}><span class="export-icon-badge">${icon('layers',24)}</span><span><b>Production SVG 1:1</b><small>Artwork · mm</small></span>${icon('download',17)}</button><button data-action="prod-zip" class="action-card export-card export-card--zip ${!ready?'disabled':''}" aria-disabled="${!ready}" ${ready?'':'disabled'}><span class="export-icon-badge">${icon('download',24)}</span><span><b>Production ZIP</b><small>${canSeparateProduction(j)?'แยกสีหมึก':'Artwork + ข้อมูลสเปก'}</small></span>${icon('download',17)}</button></div>
  </section>
  <details class="review-note"><summary>${icon('info',15)} วิธีพิมพ์ PDF</summary><p>พิมพ์ 100% / Actual Size ปิด Fit to Page แล้ววัดขนาดบนเอกสาร</p></details>
  </section></div>`;
}

function bottomActions(){return `<div class="bottom-controls"><button class="outline-btn" data-action="prev-step">${icon('back',17)} ย้อนกลับ</button><div class="autosave">${icon('save',15)} บันทึกเฉพาะเบราว์เซอร์นี้ · ไม่ได้แชร์ข้ามเครื่อง</div><button type="button" class="outline-btn backup-job-btn" data-action="backup-current-job">${icon('download',15)} สำรอง Project JSON</button><button class="primary-btn" data-action="next-step">${step<4?'ถัดไป · '+WORKFLOW_NAMES[WORKFLOW_STAGES.indexOf(step)+1]:'กลับไปแก้ไข Artwork'} ${icon('arrow',18)}</button></div>`;}
function editorFooter(){return `<footer class="legal-inline">ระบบ Pilot: ตำแหน่งโลโก้ในภาพเป็นภาพจำลอง ต้องตรวจความถูกต้องของ Product Master, ตัวสินค้า และไฟล์เวกเตอร์ก่อนใช้ผลิตจริง<small class="sc-custom-credit">Create and Develop by Somchai Sompiew - SC Work</small></footer>`;}
function sleeveEditorActive(){return view==='editor'&&job().artworkType==='sleeve';}
function folderEditorActive(){return view==='editor'&&job().artworkType==='folder';}
function otherEditorActive(){return sleeveEditorActive()||folderEditorActive();}
function artworkMethodPicker(j){
  const method=j.artworkType==='folder'?'Folder':j.artworkType==='sleeve'?'Sleeve':productionMethod(j);
  const options=[...PRODUCTION_METHODS.map(value=>({value,label:value})),{value:'Sleeve',label:'ปลอกสวมกล่อง'},{value:'Folder',label:'แฟ้มสั่งทำ (Custom Folder)'}];
  return `<label class="artwork-method-picker"><span>ประเภทงาน</span>${select(options,method,'id="production-method" data-production-method="1"')}</label>`;
}
function editor(){if(folderEditorActive())return folderWorkspace(job(),icon,artworkMethodPicker(job()));if(sleeveEditorActive())return sleeveWorkspace(job(),icon,artworkMethodPicker(job()));if(step===3)return logoEditor();return `<div class="editor-page"><main class="workspace">${workflowRibbon()}${step===2?productStrip():''}${step===1?productStep():step===2?`<div class="main-editor-grid">${photoPanel()}${variantsPanel()}</div>`:`<div class="review-stage">${templatePreview()}${proofStep()}</div>`}${bottomActions()}${editorFooter()}</main></div>`;}
function dashboard(){let html=`<main class="content-page"><div class="page-hero"><div><div class="eyebrow">SCCUSTOM / SALES WORKFLOW</div><h1>งาน Artwork ของฉัน</h1><p>สร้างงาน แก้ไข ทำซ้ำ และสำรองงานด้วย Project JSON หรือ Google Drive</p></div><button class="primary-btn" data-action="new-job">+ สร้าง Artwork ใหม่</button></div>
<div class="stat-grid"><div class="stat-card"><small>Total Jobs</small><strong>${jobs.length}</strong><span>บันทึกในเบราว์เซอร์นี้</span></div><div class="stat-card"><small>Draft</small><strong>${jobs.filter(j=>!j.customerApproved).length}</strong></div><div class="stat-card"><small>Approved</small><strong>${jobs.filter(j=>j.customerApproved).length}</strong><span>Sales-side record</span></div><div class="stat-card"><small>Product Masters</small><strong>${productCatalog().length}</strong><span>${CATALOG_BRANDS.length} แบรนด์ที่รองรับ</span></div></div>
<div class="panel jobs-card"><div class="card-title-row"><h3>Recent Artwork</h3><button class="outline-btn small" data-action="import-job">${icon('upload',15)} Import Project JSON</button></div><input type="file" id="project-import" hidden accept="application/json,.json"/><div class="table-wrap"><table class="jobs-table"><thead><tr><th>JOB NO.</th><th>ลูกค้า / สินค้า</th><th>รหัสแผนก</th><th>ผู้ขอใช้บริการ</th><th>REV</th><th>สถานะ</th><th>แก้ไขล่าสุด</th><th>จัดการ</th></tr></thead><tbody>${jobs.map((j,i)=>`<tr><td><b>${e(j.id)}</b></td><td>${e(j.customer||'ยังไม่ระบุลูกค้า')}<small>${j.artworkType==='folder'?'แฟ้มสั่งทำ':j.artworkType==='sleeve'?'ปลอกสวมกล่อง':e(productDisplayName(j.productSpec||PRODUCT))}</small></td><td>${e(j.departmentCode||'—')}${j.departmentName?`<small>${e(j.departmentName)}</small>`:''}</td><td>${e(j.representative||'—')}</td><td>Rev. ${j.revision}</td><td>${pill(j.customerApproved?'Approved':'Draft',j.customerApproved?'success':'warning')}</td><td>${new Date(j.modifiedAt||Date.now()).toLocaleString('th-TH',{dateStyle:'short'})}</td><td class="job-actions"><button data-action="open-job" data-id="${i}">เปิด</button><button data-action="duplicate-job" data-id="${i}">${icon('copy',14)}</button><button data-action="export-job" data-id="${i}">${icon('download',14)}</button><button data-action="delete-job" data-id="${i}" class="danger-text">${icon('trash',14)}</button></td></tr>`).join('')}</tbody></table></div></div>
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
<p class="small-footnote">ไฟล์อยู่ใน Drive ของบัญชีที่ล็อกอิน ไม่ใช่ฐานข้อมูลกลางของทีม การให้เพื่อนร่วมงานแก้ไฟล์เดียวกันต้องมีระบบแชร์สิทธิ์ Versioning และป้องกันการบันทึกทับเพิ่มเติม</p></div></main>`;if(guestDemo())html=html.slice(0,html.indexOf('<div class="panel cloud-card">'))+'<section class="panel cloud-card"><h3>Google Drive · Demo only</h3><p>ตัวอย่างการสำรองงาน ไม่เชื่อมต่อหรืออ่าน Google Drive จริงในโหมดนี้</p><button type="button" class="outline-btn" disabled>เชื่อม Google Drive</button></section></main>';return html;}
function library(){const catalog=productCatalog();return `<main class="content-page"><div class="page-hero"><div><div class="eyebrow">PRODUCT MASTER / ASSET MANAGEMENT</div><h1>คลังสินค้าและ Product Master</h1><p>8 แบรนด์ · ตั้งชื่อไฟล์อัตโนมัติ · ภาพ WebP · Print Area เป็นหน่วย mm</p></div>${pill(guestDemo()?'Admin-Demo · Local เท่านั้น':'Local Admin — Pilot','warning')}</div>
<div class="brand-chip-grid">${CATALOG_BRANDS.map(b=>`<span>${e(b.name)} <small>${b.code}</small></span>`).join('')}</div>
<div class="library-grid"><section class="panel library-data"><h3>เพิ่ม Product Master</h3><form id="product-admin-form" class="admin-form"><label>Brand${select(CATALOG_BRANDS.map(b=>({value:b.name,label:b.name})),'Quantum','name="brand"')}</label><label>ชื่อรุ่น (Model)<input name="model" required placeholder="เช่น SMOOTH 05"/></label><label>ประเภทสินค้า<input name="type" value="ปากกาลูกลื่น"/></label><label>หัวปากกา<input name="nib" value="0.5 mm"/></label><label>ความยาวสินค้า (mm)<input name="length" type="number" min="1" step="0.1" value="140"/></label><label>พื้นที่พิมพ์กว้าง (mm)<input name="width" type="number" min="0.1" step="0.1" value="28.3" required/></label><label>พื้นที่พิมพ์สูง (mm)<input name="height" type="number" min="0.1" step="0.1" value="4.5" required/></label><label class="span-all">เพิ่มรูปสีสินค้า (PNG, JPG, WebP) <input id="product-assets" type="file" accept="image/png,image/jpeg,image/webp" multiple/></label><p class="small-footnote span-all">ใช้ภาพด้านข้าง 2400×800 px PNG Transparent เป็น Master แนะนำ จากนั้นระบบย่อภาพลงเป็น WebP Preview ขนาดไม่เกิน 1600×533 px และตั้งชื่อไฟล์สำหรับจัดเก็บใน Drive</p><button class="primary-btn span-all" type="submit">+ เพิ่มสินค้าในคลัง Local</button></form></section>
<section class="panel library-data"><h3>รายการสินค้า (${catalog.length})</h3><div class="catalog-list">${catalog.map(p=>`<div class="catalog-row"><img src="${e(relFile(p.variants[0]?.photo||'assets/pen-sky.webp'))}" alt=""><div><b>${e(productDisplayName(p))}</b><small>${e(p.id)} · ${p.previewOnly?'รอยืนยันสเปก':p.printWidthMm+'×'+p.printHeightMm+' mm'} · ${p.variants.length} สี</small></div><button data-action="use-catalog" data-product-id="${e(p.id)}" class="outline-btn small">เลือกทำงาน</button></div>`).join('')}</div><button class="outline-btn" data-action="catalog-export">Export Product Catalog JSON</button><button class="outline-btn" data-action="catalog-import">Import Catalog JSON</button><input id="catalog-import-file" type="file" accept="application/json,.json" hidden/></section></div>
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
function localReports(){const total=jobs.reduce((s,j)=>s+activeVariants(j).reduce((sum,v)=>sum+Number(j.variants[v.id].qty||0),0),0);return `<main class="content-page"><div class="page-hero"><div><div class="eyebrow">WORKFLOW ANALYTICS</div><h1>Artwork Reports</h1><p>สถิติจากงานที่บันทึกในเบราว์เซอร์เครื่องนี้เท่านั้น</p></div></div><div class="stat-grid stat-grid-colored"><div class="stat-card kpi-jobs"><small>งานทั้งหมด</small><strong>${jobs.length}</strong><span>บันทึกในเบราว์เซอร์นี้</span></div><div class="stat-card kpi-draft"><small>งานที่ยังไม่อนุมัติ</small><strong>${jobs.filter(j=>!j.customerApproved).length}</strong><span>Draft / ต้องดำเนินการต่อ</span></div><div class="stat-card kpi-approved"><small>บันทึกว่าอนุมัติแล้ว</small><strong>${jobs.filter(j=>j.customerApproved).length}</strong><span>สถานะจาก Sales เท่านั้น</span></div><div class="stat-card kpi-quantity"><small>จำนวนชิ้นโดยประมาณ</small><strong>${total.toLocaleString('en-US')}</strong><span>ไม่ใช่ยอดผลิตที่ยืนยัน</span></div></div><section class="panel report-panel"><h3>Approval Status</h3><div class="report-bars"><div class="bar-track"><div class="bar-fill" style="width:${jobs.length?100*jobs.filter(j=>j.customerApproved).length/jobs.length:0}%"></div></div><p>อนุมัติ ${jobs.filter(j=>j.customerApproved).length} จาก ${jobs.length} งาน (${Math.round(jobs.length?100*jobs.filter(j=>j.customerApproved).length/jobs.length:0)}%)</p></div><div class="editor-warn">${icon('info',17)} รายงานนี้ไม่เชื่อมต่อระบบ CRM, ฐานข้อมูล หรือข้อมูลพนักงานอื่น และไม่ใช่ยอดสั่งผลิตที่ยืนยันแล้ว</div></section>${auditTrailPanel()}</main>`;}
let reportFilters=reportDates(),reportData=null,reportStatus='idle',reportError='',reportEpoch=0,reportDemo=false,liveReportFilters=null,reportUserMetric='jobs';
function reports(){const html=executiveDashboard(reportData,reportFilters,reportStatus,reportError,reportDemo||guestDemo(),reportUserMetric,guestDemo());return (reportDemo||guestDemo())?html:html.replace('</main>','<details class="panel exec-report-table"><summary>ประวัติ Export ในเครื่องนี้ (ไม่ใช่รายงานองค์กร)</summary>'+auditTrailPanel()+'</details></main>');}
async function refreshExecutiveReport(){
  if(!reportAccess()||view!=='reports')return;
  if(guestDemo()){
    if(!reportDemo){reportDemo=true;reportFilters=demoReportDates();}
    try{reportData=guestDemoReport(reportFilters);reportStatus='ready';reportError='';}catch(err){reportData=null;reportStatus='error';reportError=err.message;}
    render();return;
  }
  const current=++reportEpoch;reportStatus='loading';reportError='';render();
  try{const data=await loadAnalyticsReport(reportFilters,reportDemo);
    if(current!==reportEpoch||view!=='reports'||!adminAccess())return;
    if(!!data?.demo!==reportDemo)throw Error('Report mode mismatch: no data displayed');
    reportData=data;reportStatus='ready';render();
  }catch(error){if(current===reportEpoch&&view==='reports'&&adminAccess()){reportData=null;reportStatus='error';reportError=error.message;render();}}
}
function clearExecutiveReport(){reportEpoch++;reportData=null;reportStatus='idle';reportError='';if(reportDemo){reportFilters=liveReportFilters||reportDates();reportDemo=false;liveReportFilters=null;}}
function help(){return `<main class="content-page"><div class="page-hero"><div><div class="eyebrow">USER GUIDE / SAFE PRODUCTION</div><h1>คู่มือและข้อกำหนดการใช้งาน</h1><p>สิ่งที่ Sales ต้องตรวจสอบทุกครั้งก่อนส่ง Artwork ให้ลูกค้าหรือโรงงาน</p></div></div><div class="panel help-panel"><h3>Artwork & Printing Notes</h3>${NOTICES.map((t,i)=>`<div class="help-row"><span>${i+1}</span><p>${e(t)}</p></div>`).join('')}<h3>Workflow ที่แนะนำ</h3><p>เลือกสินค้าและสีด้าม → อัปโหลดโลโก้ SVG / ข้อความ → จัดวางและปรับสีสกรีน → สรุปสีและจำนวน → Customer Proof → อนุมัติ Revision → Export SVG/Separation ZIP → ให้ Prepress ตรวจงาน</p><h3>ข้อจำกัดของ Pilot นี้</h3><p>ไม่มี Login, Cloud Database, การแชร์งานข้ามเครื่อง, การเชื่อมต่อ ERP, ลายเซ็นดิจิทัล หรือ Preflight ระดับโรงงาน การบันทึก Draft อยู่ใน LocalStorage ของเครื่องและเบราว์เซอร์ที่เปิดใช้งานเท่านั้น</p><p>ไฟล์ SVG จากระบบเป็นเวกเตอร์จริงหน่วยมิลลิเมตรสำหรับงานที่อัปโหลดเป็น SVG Path และผ่านเงื่อนไขในระบบ แต่การอ้างอิงชื่อ Spot Colour ยังคงอยู่ใน Manifest/สเปก ไม่ใช่ Spot Separation ใน PDF แบบ Native; โรงงานต้องตรวจและกำหนด Spot Colours ใหม่ก่อนผลิต</p><p>การสร้าง PDF ใช้คำสั่ง Print / Save as PDF ของเบราว์เซอร์ ตั้ง Scale = 100%, ปิด Fit to Page และตรวจวัดขนาดบนไฟล์ที่ได้</p><button class="outline-btn" data-action="go-view" data-view="editor">${icon('back',16)} กลับไป Artwork Studio</button></div></main>`;}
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
  const prior=j.textArtwork||{};
  const family=field==='family'?value:prior.family;
  const local=localArtworkFont(family);
  const customFont=Boolean(local)||field!=='family'&&(prior.customFont===true||String(family||'').startsWith('SCFont'));
  j.textArtwork={...prior,[field]:value,status:'not-generated',fontFileName:'',customFont,
    ...(field==='family'&&local?{weight:400}:{})};
  j.logo=draftText(j.textArtwork);j.savedTextOutline=null;
  changed(true);
  const pending=outlineStates.get(j);
  clearTimeout(pending?.timer);
  outlineStates.delete(j);
  if(printableText(j.textArtwork).trim()&&(!j.textArtwork.customFont||localArtworkFont(j.textArtwork.family))){
    const spec=j.textArtwork;
    outlineStates.set(j,{spec,label:'กำลังเตรียมฟอนต์…',timer:setTimeout(()=>void applyArtworkFont(j,spec),300)});
  }
}
function textOutlineStatus(j){
  const spec=j.textArtwork;
  if(!printableText(spec).trim())return 'พิมพ์ข้อความเพื่อดูตัวอย่างบนด้าม';
  if(j.logo.vector)return 'ใช้ฟอนต์ '+(spec.fontFileName||j.logo.fontFamily||spec.family);
  return outlineStates.get(j)?.label||(spec.customFont?'เพิ่มไฟล์ฟอนต์เดิมจากเครื่องเพื่ออัปเดตข้อความ':'ตัวอย่างข้อความ');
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
    const family=catalog&&!isArtworkFont(spec.family)?'Prompt':spec.family;
    if(!catalog&&spec.customFont&&!localArtworkFont(family))throw Error('กรุณาเพิ่มไฟล์ฟอนต์เดิมจากเครื่อง');
    const typeface=await artworkTypeface(family,spec.weight);
    const result=outlineWithTypeface(typeface,text,spec.trackingEm||0,lineSizes);
    if(!isCurrent()||outlineStates.get(j)!==attempt)return;
    j.logo=result;j.textArtwork={...spec,family:family||'Prompt',customFont:Boolean(localArtworkFont(family)),fontFileName:result.fontFileName,status:'outlined'};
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
  if(copy.penPlacement)copy.penPlacement=penPlacement(copy);
  delete copy.autoPrintArea;
  copy.logo=cleanArtworkAsset(copy.logo);
  copy.savedLogo=cleanArtworkAsset(copy.savedLogo);
  copy.savedTextOutline=cleanArtworkAsset(copy.savedTextOutline);
  if(copy.sleeveArtwork)copy.sleeveArtwork=cleanSleeveDraft(copy.sleeveArtwork);
  if(copy.folderArtwork)copy.folderArtwork=cleanFolderDraft(copy.folderArtwork);
  if(copy.productSpec){const p=copy.productSpec;if(!p.variants?.length||!Number.isFinite(+p.printWidthMm)||!Number.isFinite(+p.printHeightMm)||+p.printWidthMm<=0||+p.printHeightMm<=0)throw Error('Product Spec ไม่ถูกต้อง');}
  return {...newJob(),...copy,productSpec:copy.productSpec??null,id:retainId?copy.id:newJob().id,analyticsJobKey:retainId?copy.analyticsJobKey:undefined,status:retainId?copy.status:'Draft',customerApproved:retainId?copy.customerApproved:false,approvedAt:retainId?copy.approvedAt:null,ackNotes:retainId?copy.ackNotes:false};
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
  if(ev.target.id==='executive-bu'){ev.preventDefault();if(!adminAccess()||view!=='reports'||reportDemo)return;
    const values=Object.fromEntries(new FormData(ev.target));const b=ev.target.querySelector('button[type="submit"]');if(b)b.disabled=true;
    try{const result=await saveReportBU(values.email,values.bu);notify(result.auditLogged===false?'บันทึก BU แล้ว แต่ Audit Log ไม่สำเร็จ':'บันทึก BU เรียบร้อย');void refreshExecutiveReport();}
    catch(error){notify(error.message,true);}finally{if(b)b.disabled=false;}return;}
  if(ev.target.id==='executive-filter'){ev.preventDefault();if(reportAccess()&&view==='reports'){const values=Object.fromEntries(new FormData(ev.target));reportFilters={from:values.from,to:values.to,bu:values.bu,brand:values.brand,user:values.user};void refreshExecutiveReport();}return;}
  if(ev.target.id!=='product-admin-form')return;ev.preventDefault();if(!localCatalogAccess())return;
  const scopeAtStart=demoWorkspace;
  const form=ev.target,info=Object.fromEntries(new FormData(form)),fileList=[...(form.querySelector('#product-assets')?.files||[])];
  try{
    if(!fileList.length)throw Error('กรุณาแนบภาพสินค้าอย่างน้อย 1 สี');
    if(fileList.length>12)throw Error('Pilot รับรูปไม่เกิน 12 ไฟล์ต่อรุ่น');
    const brand=CATALOG_BRANDS.find(b=>b.name===info.brand),model=String(info.model||'').trim().replace(/\s+/g,' ').toUpperCase();
    const series=brand&&model.startsWith(brand.code+'-')?model.slice(brand.code.length+1).trim():model;
    const code=series.replace(/[^a-zA-Z0-9_-]/g,'-');
    if(!brand||!code)throw Error('กรุณากำหนด Brand และ Model');
    const id=brand.code+'-'+code;
    if(productCatalog().some(p=>p.id===id||productDisplayName(p)===brand.code+'-'+series))throw Error('มี Product ID นี้แล้ว');
    const variants=[];
    for(let i=0;i<fileList.length;i++){
      const f=fileList[i],variant=f.name.replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9_-]/g,'-').toLowerCase()||'color-'+(i+1);
      const image=await resizeProductImage(f);
      variants.push({id:variant+'-'+(i+1),name:variant,en:variant,swatch:['#37c5d9','#ed9fb8','#f1d551','#71c59d','#9d8cd2','#334155'][i%6],photo:image.data,fileName:proposedFilename(brand.code,code,variant),sourceImageSize:[image.sourceWidth,image.sourceHeight]});
    }
    const p={id,brand:brand.name,model:code,series,type:info.type||'ปากกา',nib:info.nib||'-',name:brand.code+'-'+series,printProcess:'Silkscreen',lengthMm:+info.length,printWidthMm:+info.width,printHeightMm:+info.height,variants,verified:false,specVersion:1};
    if(!localCatalogAccess()||scopeAtStart!==demoWorkspace)throw Error('สิทธิ์หรือโหมดการใช้งานเปลี่ยนแล้ว');saveProductMaster(p);render();notify('เพิ่ม '+brand.name+' / '+code+' ลง Product Master แล้ว (ยังไม่ยืนยันสเปกโรงงาน)');
  }catch(err){notify(err.message||'เพิ่มสินค้าไม่ได้',true);}
});
function logoDropOverlay(){
  return `<div class="logo-drop-overlay" data-logo-drop-overlay aria-hidden="true"><div class="logo-drop-orbit"><span></span><span></span><span class="logo-drop-mark">${icon('upload',48)}</span></div><strong>วางไฟล์โลโก้ได้เลย</strong><p>SVG · PNG · JPG · WebP</p></div>`;
}
let entryMotionBusy=false;
async function enterWorkspace(){
 if(entryMotionBusy)return;
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(reduced||!document.body||!Element.prototype.animate){view='home';render();window.scrollTo?.(0,0);return;}
 entryMotionBusy=true;
 const overlay=document.createElement('div');overlay.className='entry-motion-curtain';overlay.setAttribute('aria-hidden','true');
 overlay.innerHTML='<div class="startup-lockup"><img class="startup-logo" src="./assets/dhas-designpro-logo.webp" alt="" width="528" height="720"><div class="startup-progress"></div></div>';
 document.body.append(overlay);
 const previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
 const play=(frames,options)=>overlay.animate(frames,options).finished.catch(()=>{});
 try{
 await play([{opacity:0},{opacity:1}],{duration:220,easing:'ease-out',fill:'forwards'});
 view='home';render();window.scrollTo?.(0,0);
 await new Promise(resolve=>setTimeout(resolve,650));
 await play([{opacity:1},{opacity:0}],{duration:300,easing:'ease-in-out',fill:'forwards'});
 }finally{overlay.remove();document.body.style.overflow=previousOverflow;entryMotionBusy=false;}
}
function render(){
  // Never render reports, inventory or metrics while an existing session is being verified.
  if(deferredAdminView){
    const dock=document.getElementById?.('workspace-dock');if(dock)dock.hidden=true;
    document.documentElement?.classList?.remove?.('workspace-dock-ready');
    app.innerHTML='<main class="content-page"><section class="panel" role="status"><h2>กำลังตรวจสอบสิทธิ์ Admin / Owner…</h2><p>กำลังยืนยันบัญชีกับ Central Hub</p></section></main>';
    return;
  }
  if(!viewAllowed(view)){if(view==='reports')clearExecutiveReport();view=rememberedEntry()?'home':'landing';}
  capabilityObserver?.disconnect();
  syncRoute();
  disposeSleeve();
  disposeFolder();
  logoDragDepth=0;
  applyVisualTheme();
  document.querySelectorAll('[data-studio-disclosure]').forEach(panel=>{
    if(panel.open)studioPanels.add(panel.dataset.studioDisclosure);
    else studioPanels.delete(panel.dataset.studioDisclosure);
  });
  document.documentElement?.classList?.toggle?.('artwork-preview-open',artworkPreviewOpen&&view==='editor');
  const publicView=view==='landing'||(view==='capabilities'&&!rememberedEntry());
  document.documentElement?.classList?.toggle?.('entry-active',publicView);
  if(publicView){
    const dock=document.getElementById?.('workspace-dock');
    if(dock) dock.hidden=true;
    document.documentElement?.classList?.remove?.('workspace-dock-ready');
    app.innerHTML=`${view==='capabilities'?capabilitiesPage():entryPage()}<div id="toast" role="status" aria-live="polite" class="toast"></div>${languageDialogOpen?languageDialog():''}`;
    applyUiLanguage(app);mountPrivacy(currentLanguage(),view==='landing');if(view==='landing')bindIdentityLogin();if(view==='capabilities')bindCapabilityMotion();return;
  }
  app.innerHTML=`${header()}${guestDemo()?'<div class="exec-demo-banner guest-demo-indicator" role="status"><strong>Guest (Admin-Demo)</strong><span>แสดงข้อมูลจำลอง · งานทดลองจัดเก็บแยก · ไม่มีสิทธิ์แก้ไขระบบจริง</span></div>':''}${view==='home'?designToolsPage(currentLanguage(),icon,guestDemo()?'Admin-Demo':googleProfile()?'Google':'Guest',{companyBarcode:!companySsoEnabled()&&companyBarcodeEligible(),barcodeReady:barcodezyReady()}):['qr','image'].includes(view)?utilityPage(view,currentLanguage(),icon):view==='editor'?editor():view==='dashboard'?dashboard():view==='library'?library():view==='converter'?converterPage():view==='barcode'?barcodePage():view==='capabilities'?capabilitiesPage(true):view==='roster'?renderRoster(job()):view==='reports'?reports():view==='admin-demo'?demoMembersPage():view==='profile'?accountPage():help()}${artworkPreviewOpen&&view==='editor'?artworkPreviewDialog():''}<div id="toast" role="status" aria-live="polite" class="toast"></div>${languageDialogOpen?languageDialog():''}${view==='editor'&&step===3&&!otherEditorActive()&&artworkMode(job())!=='text'?logoDropOverlay():''}`;
  applyUiLanguage(app);
  mountPrivacy(currentLanguage(),false);if(view==='profile')bindIdentityLogin();
  const dock=document.getElementById?.('workspace-dock');
  if(dock&&(folderEditorActive()||['home','qr','image','reports','admin-demo'].includes(view))){dock.hidden=true;document.documentElement?.classList?.remove?.('workspace-dock-ready');}
  else if(dock){
    syncWorkspaceDock(dock,{language:currentLanguage(),view,step,modal:languageDialogOpen||artworkPreviewOpen,icon,onStep:next=>{
      const returning=view!=='editor';
      if(returning){view='editor';artworkPreviewOpen=false;render();window.scrollTo?.({top:0,behavior:'instant'});}
      goToStage(next);
    }});
    document.documentElement?.classList?.add?.('workspace-dock-ready');
  }
  syncPenPhotoFrames();refreshAutoArea();
  const allColourToggle=app.querySelector?.('#select-all-variants');
  if(allColourToggle){const count=activeVariants(job()).length;allColourToggle.indeterminate=count>0&&count<PRODUCT.variants.length;}
  if(view==='editor'&&step===3&&!otherEditorActive())updateLineMeasurements();
  if(view==='capabilities')bindCapabilityMotion();
  if(view==='home')bindDesignTools(app.querySelector?.('[data-design-tools]'),currentLanguage(),icon);
  if(['qr','image'].includes(view))void bindUtility(app.querySelector?.('[data-utility]'),currentLanguage());
  if(view==='converter')bindConverter(app.querySelector?.('[data-file-converter]'));
  if(folderEditorActive())initFolder(app.querySelector?.('[data-folder-workspace]'),job(),persist,icon);
  if(sleeveEditorActive())initSleeve(app.querySelector?.('[data-sleeve-workspace]'),job(),persist);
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
function operationalSnapshot(j){
  if(!j?.analyticsJobKey)return null;
  const product=j.productSpec||PRODUCT,method=j.artworkType==='folder'?'Folder':j.artworkType==='sleeve'?'Sleeve':productionMethod(j,product);
  const ready=method==='Folder'||method==='Sleeve'?false:
    (artworkMode(j)!=='logo'&&!!printableText(j.textArtwork).trim())||
    (artworkMode(j)!=='text'&&j.logo?.sourceType!=='demo'&&!!(j.logo?.data||j.logo?.markup));
  return analyticsSnapshot(j,product,method,ready);
}
function recordOperational(j,action,extra={}){
  if(guestDemo()||demoWorkspace)return;const snapshot=operationalSnapshot(j);if(snapshot)queueAnalytics(action,snapshot,extra);
}
// Estimate active editor time, not attendance. Only record capped, visible,
// recently active intervals for an intentionally saved job; no input values.
let lastWorkInput=0,activeSeconds=0,activeKey='',lastTick=0;
function markWork(){if(view==='editor'&&job()?.analyticsJobKey)lastWorkInput=Date.now();}
function flushWork(){
  if(activeSeconds>0&&activeKey){
    const target=jobs.find(j=>j.analyticsJobKey===activeKey);
    if(target)recordOperational(target,'work.interval',{activeSeconds:Math.min(900,Math.max(1,Math.round(activeSeconds)))});
  }
  activeSeconds=0;
}
function analyticsTick(){
  const now=Date.now(),key=view==='editor'?job()?.analyticsJobKey||'':'';
  if(key!==activeKey){flushWork();activeKey=key;lastWorkInput=0;}
  const delta=lastTick?Math.min(30,(now-lastTick)/1000):0;
  if(key&&document.visibilityState==='visible'&&now-lastWorkInput<60000)activeSeconds+=delta;
  lastTick=now;
  if(activeSeconds>=870)flushWork();
}

function nextJob(){jobs.unshift(newJob());jobIndex=0;activateJobProduct(job());pendingBrand='';step=1;view='editor';persist();render();}
function afterCritical(){changed(true);render();}
function afterInkEdit(selector,match=()=>true){
  const scroll=document.querySelector('.studio-inspector')?.scrollTop;
  afterCritical();
  const panel=document.querySelector('.studio-inspector');
  if(panel&&Number.isFinite(scroll))panel.scrollTop=scroll;
  const target=[...document.querySelectorAll(selector)].find(match);
  target?.focus?.({preventScroll:true});
}
function setPrintInk(j,variant,index,value){
  if(isEngraving(j)||!Number.isInteger(index)||index<0||index>=j.inkCount||
    (variant?j.sameInk||!j.variants?.[variant]:!j.sameInk)||(!ink(value).key&&value!==CUSTOM_INK&&value!==''))return false;
  const list=variant?j.variants[variant].inks:j.sharedInks;
  if(!Array.isArray(list)||list[index]===value)return false;
  list[index]=value;
  return true;
}
function rosterProduct(j){
  const active=activeVariants(j);
  const variant=active.find(v=>v.id===j.selectedVariant)||active[0]||PRODUCT.variants[0];
  const safe=position(j).safe;
  return {jobId:j.id,customer:j.customer||'',model:productDisplayName(PRODUCT),variant:variant.name,
    photo:relFile(stickerPhoto(j,PRODUCT,variant)),flip:printSide(j)==='standard',
    length:PRODUCT.lengthMm,width:safe.width,height:safe.height};
}
function renderRoster(j){
  const product=rosterProduct(j);
  return rosterWorkspace(j,product,currentRosterPlan(j,product));
}
function currentRosterPlan(j,product=rosterProduct(j)){
  const saved=rosterPlans.get(j);
  return saved?.spec===j.engravingRoster&&saved?.product===JSON.stringify(product)?saved.plan:null;
}
function editRoster(j,field,value){
  j.engravingRoster={...rosterSettings(j.engravingRoster),[field]:value};
  if(field==='family'&&localArtworkFont(value))j.engravingRoster.weight=400;
  rosterPlans.delete(j);
  changed(false);
  const print=document.querySelector('[data-action="print-roster"]');
  if(print)print.disabled=true;
  const preview=document.querySelector('[data-roster-preview]');
  if(preview)preview.hidden=true;
  const count=document.querySelector('[data-roster-count]');
  if(count)count.textContent=rosterNames(j.engravingRoster.names).length+' รายชื่อ';
  const status=document.querySelector('[data-roster-status]');
  if(status)status.textContent='';
}
function chooseArtworkFont(j,id,scope){
  if(!isArtworkFont(id))return;
  if(scope==='roster')editRoster(j,'family',id);
  else if(artworkMode(j)!=='logo'){updateText(j,'family',id);normalizePlacement(j);}
  render();document.querySelector('[data-font-family]')?.focus({preventScroll:true});
}
function needsProductModel(){
  if(!pendingBrand)return false;
  const model=document.querySelector('[data-product]:not(:disabled)');
  (model||document.querySelector('[data-product-brand]'))?.focus({preventScroll:true});
  notify(model?'เลือกรุ่นของ '+pendingBrand+' ก่อน':'ยังไม่มีรุ่นของ '+pendingBrand+' ใน Product Master',true);
  return true;
}
function goToStage(next,advance=false){
  const previous=step,j=job();
  if(previous===1&&next!==1&&needsProductModel())return;
  if(previous===1&&next!==1&&!activeVariants(j).length){notify('เลือกสีด้ามอย่างน้อย 1 สีเพื่อดำเนินการต่อ',true);return;}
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
// Native details toggle fires for mouse, touch, keyboard and programmatic opening.
app.addEventListener('toggle',ev=>{
  const menu=ev.target;
  if(!menu.matches?.('details[data-ai-assist]'))return;
  if(!menu.open){refreshBirdGuide();return;}
  const bubble=app.querySelector?.('[data-chang-bird-tip]');
  if(!bubble)return;
  lastChangBirdGreeting=nextChangBirdGreeting(lastChangBirdGreeting);
  bubble.textContent=CHANG_BIRD_GREETINGS[lastChangBirdGreeting];
},true);
// Play the landing pose on pointer exit without creating timers that outlive a render.
window.addEventListener?.('keydown',ev=>{if(view==='home'&&ev.key==='/'&&!ev.ctrlKey&&!ev.metaKey&&!ev.target?.matches?.('input,textarea,[contenteditable]')&&!languageDialogOpen){ev.preventDefault();app.querySelector?.('.dt-search input')?.focus();}});
app.addEventListener('pointerover',ev=>{
  if(ev.pointerType==='touch')return;
  const trigger=ev.target.closest?.('.ai-assist-trigger');
  if(trigger&&!trigger.contains(ev.relatedTarget))trigger.removeAttribute('data-assist-return');
});
app.addEventListener('pointerout',ev=>{
  if(ev.pointerType==='touch')return;
  const trigger=ev.target.closest?.('.ai-assist-trigger');
  if(trigger&&!trigger.contains(ev.relatedTarget))trigger.setAttribute('data-assist-return','');
});
app.addEventListener('click',async ev=>{
  if(!ev.target.closest('[data-ai-assist]')){const menu=app.querySelector?.('[data-ai-assist][open]');if(menu)menu.open=false;}
  const btn=ev.target.closest('[data-action]');if(!btn)return;
  if(btn.dataset.action==='barcode-open'&&(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey))return;
  ev.preventDefault();const action=btn.dataset.action,j=job();
  try{
    if(action==='executive-toggle-demo'){
      if(guestDemo()&&view==='reports'){reportDemo=true;reportFilters=demoReportDates();reportData=null;void refreshExecutiveReport();return;}
      if(!adminAccess()||view!=='reports')return;
      if(reportDemo){reportFilters=liveReportFilters||reportDates();reportDemo=false;liveReportFilters=null;}
      else{liveReportFilters={...reportFilters};reportDemo=true;reportFilters=demoReportDates();}
      reportData=null;void refreshExecutiveReport();return;
    }
    if(action==='executive-check-identity'){
      if(!adminAccess()||view!=='reports')return;
      btn.disabled=true;
      try{const result=await checkAnalyticsIdentity();if(view==='reports'&&adminAccess())notify(result.verified?'ยืนยันบัญชี Google สำเร็จ · '+(result.enabled?'พร้อมเก็บสถิติตามขอบเขต':'ยังปิดเก็บสถิติสำหรับบัญชีนี้'):'ไม่สามารถยืนยันบัญชีได้',!result.verified);}
      catch(error){if(view==='reports'&&adminAccess())notify('ตรวจสอบบัญชีไม่สำเร็จ: '+error.message,true);}
      finally{btn.disabled=false;}
      return;
    }
    if(action==='executive-refresh'){void refreshExecutiveReport();return;}
    if(action==='demo-member-save'){
      if(!guestDemo()||view!=='admin-demo')return;
      const role=app.querySelector('[data-demo-role="'+btn.dataset.member+'"]')?.value;
      if(updateDemoMember(btn.dataset.member,role)){render();notify('บันทึกเฉพาะสมาชิกตัวอย่าง');}else notify('Admin / Owner ถูกล็อกไว้',true);return;
    }
    if(demoWorkspace&&['save-client','profile-save-client','drive-connect','drive-disconnect','drive-save','drive-list','drive-open'].includes(action)){notify('Demo ไม่เชื่อมต่อบัญชีหรือ Drive จริง',true);return;}
    if(action==='executive-csv'){if(reportAccess()&&reportStatus==='ready'&&view==='reports'&&(guestDemo()?reportData?.demo===true:true))downloadText(executiveCsv(reportData),(reportDemo?'SCCUSTOM-DEMO-':'SCCUSTOM-Executive-')+reportFilters.from+'-'+reportFilters.to+'.csv','text/csv;charset=utf-8');return;}
    if(action==='executive-xlsx'){if(reportAccess()&&reportStatus==='ready'&&view==='reports'&&(guestDemo()?reportData?.demo===true:true))downloadBlob(executiveXlsx(reportData),(reportDemo?'SCCUSTOM-DEMO-':'SCCUSTOM-Executive-')+reportFilters.from+'-'+reportFilters.to+'.xlsx');return;}
    if(action==='executive-print'){if(reportAccess()&&reportStatus==='ready'&&view==='reports'&&(guestDemo()?reportData?.demo===true:true))window.print();return;}
    if(action==='open-preview'){if(needsProductModel())return;artworkPreviewOpen=true;languageDialogOpen=false;render();document.querySelector('.artwork-preview-close')?.focus();return;}
    if(action==='close-preview'){artworkPreviewOpen=false;render();document.querySelector('[data-action="open-preview"]')?.focus();return;}
    if(action==='toggle-theme'){toggleVisualTheme();render();return;}
    if(action==='backup-current-job'){copyProject(j);notify('ดาวน์โหลดไฟล์ JSON สำรองสำหรับเปิดงานต่อในเครื่องอื่นแล้ว');return;}
    if(action==='language-open'){languageDialogOpen=true;render();document.querySelector('.language-close')?.focus();return;}
    if(action==='language-close'){languageDialogOpen=false;render();document.querySelector('[data-action="language-open"]')?.focus();return;}
    if(action==='language-select'){if(!changeLanguage(btn.dataset.code))return;languageDialogOpen=false;render();document.querySelector('[data-action="language-open"]')?.focus();return;}
    if(action==='profile-save-client'){setClientId(document.querySelector('#profile-client-id')?.value);render();notify('บันทึก Google OAuth Client ID แล้ว');return;}
    if(action==='barcode-open'){const mode=btn.dataset.barcodeMode==='batch'?'batch':'single';
      if(googleProfile()&&await prepareCompanySsoIdentity(googleProfile()?.email)&&companyBarcodeEligible()&&!barcodezyReady())beginBarcodeAfterLogin();
      if(companyBarcodeEligible()){
        if(companySsoEnabled()){
          if(barcodezySsoState()==='public'){notify('บัญชีนี้ยังไม่ได้รับสิทธิ์ Master · ใช้ฐาน Guest');window.location.assign(guestBarcodeUrl(mode));return;}
          if(!openCompanyBarcode('barcode',mode))notify('โปรดอนุญาตหน้าต่าง Barcodezy เฉพาะเว็บไซต์นี้ แล้วกดอีกครั้ง',true);return;
        }
        if(!openCompanyBarcode('barcode',mode))window.location.assign('https://barcodezyofficial.vercel.app/?workspace=direct-company-pilot&open=barcode&mode='+mode);return;
      }
      window.location.assign(guestBarcodeUrl(mode));return;
    }
    if(action==='barcode-master'){if(!companyBarcodeEligible()||(companySsoEnabled()&&!barcodezyCanManage())){notify('ไม่อยู่ในสิทธิ์อัปเดตข้อมูลสินค้า',true);return;}if(!openCompanyBarcode('master')){if(companySsoEnabled())notify('โปรดอนุญาตหน้าต่าง Barcodezy แล้วกดอีกครั้ง',true);else window.location.assign('https://barcodezyofficial.vercel.app/?workspace=direct-company-pilot');}return;}
    if(action==='entry-home'){if(demoWorkspace)clearExecutiveReport();setEntry('');view='landing';artworkPreviewOpen=false;render();window.scrollTo?.(0,0);return;}
    if(entryMotionBusy)return;
    if(action==='entry-guest'||action==='entry-guest-demo'){disconnectBarcodezy();resetVerifiedRole();resetAnalyticsSession();signOutProfile();const next=action==='entry-guest-demo';setEntry(next?'guest-demo':'guest');switchDemoWorkspace(next);await enterWorkspace();return;}
    if(action==='entry-continue'){if(!googleProfile()||!restoreHubCredential())return;setEntry('google');switchDemoWorkspace(false);warmBarcodezy();await prepareCompanySsoIdentity(googleProfile()?.email);beginBarcodeAfterLogin();void verifyHubRole();await enterWorkspace();queueAnalytics('workspace.open');return;}
    if(action==='retry-role'){void verifyHubRole({force:true});render();return;}
    if(action==='profile-sign-out'){disconnectBarcodezy();resetVerifiedRole();resetAnalyticsSession();signOutProfile();setEntry('');view='landing';render();notify('ออกจากโปรไฟล์แล้ว');return;}
    if(action==='admin-portal'){if(!adminAccess())return;window.location.assign('./admin.html');return;}
    if(action==='go-view'){if(!viewAllowed(btn.dataset.view)){notify('เมนูนี้ไม่อยู่ในสิทธิ์การใช้งาน',true);return;}artworkPreviewOpen=false;view=btn.dataset.view;render();window.scrollTo?.(0,0);if(view==='profile')void verifyHubRole();if(view==='reports')void refreshExecutiveReport();return;}
    if(action==='open-roster'){
      if(!isEngraving(j))return;
      const previousProduct=PRODUCT.id;
      if(j.stickerHandling==='remove'){
        await prepareStickerPhotos(j,{id:previousProduct,variants:PRODUCT.variants.slice()});
        if(job()!==j||PRODUCT.id!==previousProduct||!isEngraving(j))return;
      }
      artworkPreviewOpen=false;view='roster';render();window.scrollTo?.(0,0);return;
    }
    if(action==='return-from-roster'){view='editor';step=3;render();return;}
    if(action==='choose-artwork-font'){chooseArtworkFont(j,btn.dataset.family,btn.dataset.scope);return;}
    if(action==='prepare-roster'){
      if(!isEngraving(j)||view!=='roster')return;
      j.engravingRoster??=rosterSettings();
      const spec=j.engravingRoster,product=rosterProduct(j),signature=JSON.stringify(product);
      const status=document.querySelector('[data-roster-status]');
      btn.disabled=true;if(status)status.textContent='กำลังจัดวางรายชื่อ…';
      try{
        const plan=await prepareRoster(spec,product);
        if(view!=='roster'||job()!==j||j.engravingRoster!==spec)return;
        rosterPlans.set(j,{spec,product:signature,plan});render();
      }catch(error){if(btn.isConnected&&status)status.textContent=error.message;}
      finally{btn.disabled=false;}
      return;
    }
    if(action==='print-roster'){const plan=currentRosterPlan(j);if(plan&&isEngraving(j))printRoster(plan);return;}
    if(action==='goto-step'){
      goToStage(Number(btn.dataset.step));
      return;
    }
    if(action==='prev-step'){goToStage(WORKFLOW_STAGES[Math.max(0,WORKFLOW_STAGES.indexOf(step)-1)]);return;}
    if(action==='next-step'){goToStage(step===4?3:WORKFLOW_STAGES[WORKFLOW_STAGES.indexOf(step)+1],true);return;}
    if(action==='save'){
      completeOtherDepartment(j);
      // Count only deliberate saves with a real job reference, never demo/refresh.
      if(googleProfile()&&(String(j.customer||'').trim()||String(j.representative||'').trim())&&j.productId)getAnalyticsJobKey(j);
      const ok=persist();refreshStudioSave();refreshBirdGuide();
      if(!ok)return;
      flushWork();recordOperational(j,'job.saved');
      if(demoWorkspace||!trackerEndpoint(TEAM_TRACKER_ENDPOINT)){notify(demoWorkspace?'บันทึก Draft ทดลองในเครื่องแล้ว':'บันทึกร่างในเบราว์เซอร์แล้ว');return;}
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
      if(!['studio-content','studio-profile','studio-design-review','studio-ink-settings'].includes(target))return;
      const node=document.getElementById(target);
      if(node?.tagName==='DETAILS'){node.open=true;node.querySelector('summary')?.focus();}else node?.focus();
      node?.scrollIntoView({block:'center'});return;
    }
    if(action==='new-job'){nextJob();return;}
    if(action==='trigger-logo'){if(!logoUploadPending)document.querySelector('#logo-file')?.click();return;}
    if(action==='import-job'){document.querySelector('#project-import')?.click();return;}
    if(action==='quality-center'){
      j.fit=94;j.offsetX=0;j.offsetY=0;delete j.penPlacement;delete j.autoPrintArea;normalizePlacement(j);afterCritical();notify('จัดกึ่งกลางในกรอบอ้างอิงแล้ว · ไม่เปลี่ยนสีหมึก');return;
    }
    if(action==='save-print-area'||action==='reset-print-area'){
      if(action==='reset-print-area')delete j.printAreaOverride;
      else{
        const area={width:Number(document.querySelector('[data-print-area-width]')?.value),height:Number(document.querySelector('[data-print-area-height]')?.value)};
        if(!validPrintArea(area,PRODUCT)){notify('ระบุขนาดพื้นที่พิมพ์ที่ถูกต้อง กว้างไม่เกินความยาวด้าม และสูง 1–50 mm',true);return;}
        j.printAreaOverride=area;
      }
      delete j.autoPrintArea;j.ackNotes=false;normalizePlacement(j);afterCritical();return;
    }
    if(action==='save-product-length'){
      const input=document.querySelector('[data-product-length]');
      if(!input||!setJobProductLength(j,input.value)){notify('ระบุความยาว 1–500 mm',true);input?.focus();return;}
      if(j.printAreaOverride&&!validPrintArea(j.printAreaOverride,PRODUCT))delete j.printAreaOverride;delete j.autoPrintArea;normalizePlacement(j);afterCritical();notify('บันทึกความยาวสำหรับรุ่นนี้แล้ว');return;
    }
    if(action==='open-job'){jobIndex=Number(btn.dataset.id);activateJobProduct(job());pendingBrand='';step=2;view='editor';persist();render();return;}
    if(action==='duplicate-job'){const source=jobs[Number(btn.dataset.id)];const cloned=structuredClone(source);cloned.id=newJob().id;delete cloned.analyticsJobKey;cloned.createdAt=new Date().toISOString();cloned.modifiedAt=cloned.createdAt;cloned.status='Draft';cloned.customerApproved=false;cloned.approvedAt=null;cloned.ackNotes=false;cloned.revision=1;jobs.unshift(cloned);jobIndex=0;activateJobProduct(job());pendingBrand='';persist();view='editor';step=1;render();notify('สร้างสำเนา Artwork แล้ว');return;}
    if(action==='delete-job'){if(jobs.length===1){notify('ต้องมีงานอย่างน้อย 1 งาน',true);return;}if(confirm('ลบงานนี้ออกจากเบราว์เซอร์หรือไม่?')){jobs.splice(Number(btn.dataset.id),1);jobIndex=0;activateJobProduct(job());pendingBrand='';persist();render();}return;}
    if(action==='export-job'){copyProject(jobs[Number(btn.dataset.id)]);return;}
    if(action==='download-design-review'){
      j.designReview={...j.designReview,status:'pending',requestedAt:new Date().toISOString()};
      changed(false);exportDesignReview(j);render();notify('ดาวน์โหลด ZIP แล้ว กรุณาส่งไฟล์ให้ทีม Design');return;
    }
    if(action==='record-design-response'){
      if(j.designReview?.status!=='pending')return;
      j.designReview={...j.designReview,status:'recorded',recordedAt:new Date().toISOString()};
      changed(false);render();notify('บันทึกว่าได้รับผลตรวจแล้ว');return;
    }
    if(action==='outline-font'){document.querySelector('#outline-font-file')?.click();return;}
    if(action==='apply-catalog-font'){
      if(!printableText(j.textArtwork).trim())throw Error('กรุณาพิมพ์ข้อความก่อน');
      await applyArtworkFont(j,j.textArtwork,true);return;
    }
    if(action==='use-catalog'){if(!localCatalogAccess())return;const p=productCatalog().find(x=>x.id===btn.dataset.productId);if(!p)throw Error('ไม่พบรุ่นนี้');j.artworkType='pen';applyProductToJob(j,p);pendingBrand='';step=1;view='editor';changed(false);render();return;}
    if(action==='download-audit-log'){
      if(!localCatalogAccess())return;
      downloadText(JSON.stringify({schema:'sccustom.export.history.v1',generatedAtUtc:new Date().toISOString(),events:readExportAuditHistory()},null,2),
        'SCCUSTOM-AUDIT-LOG-'+new Date().toISOString().slice(0,10)+'.json','application/json');
      notify('ดาวน์โหลด Export Audit Log จากเบราว์เซอร์นี้แล้ว');return;
    }
    if(action==='catalog-export'){
      if(!localCatalogAccess())return;
      const audit=createExportAudit({id:'PRODUCT-CATALOG',revision:0},'catalog-json');
      downloadText(JSON.stringify({app:'SCCUSTOM-CATALOG',version:2,exportAudit:audit,products:savedProductMasters()},null,2),
        'SCCUSTOM-Product-Catalog.json','application/json');
      recordExportAudit(audit);return;
    }
    if(action==='catalog-import'){if(!localCatalogAccess())return;document.querySelector('#catalog-import-file')?.click();return;}
    if(action==='save-client'){setClientId(document.querySelector('#google-client-id')?.value);render();notify('บันทึก Google OAuth Client ID แล้ว');return;}
    if(action==='drive-connect'){await connectDrive();render();notify('เชื่อม Google Drive สำเร็จ');return;}
    if(action==='drive-disconnect'){disconnectDrive();cloudJobs=[];render();return;}
    if(action==='drive-save'){const result=await saveJobToDrive(j);notify('บันทึกงานใน Google Drive แล้ว: '+result.id);return;}
    if(action==='drive-list'){cloudJobs=await listDriveJobs();render();notify('พบ '+cloudJobs.length+' งานบน Google Drive');return;}
    if(action==='drive-open'){const res=await fetchDriveJob(btn.dataset.fileId);const imported=validateImportedJob(res.project,true);const idx=jobs.findIndex(x=>x.id===imported.id);if(idx>=0)jobs[idx]=imported;else jobs.unshift(imported);jobIndex=idx>=0?idx:0;activateJobProduct(job());pendingBrand='';view='editor';step=2;persist();render();notify('เปิดงานจาก Google Drive แล้ว');return;}
    if(action==='preview-mode'){previewMode=btn.dataset.value;render();return;}
    if(action==='zoom-minus'){zoom=Math.max(50,zoom-25);render();return;}
    if(action==='zoom-plus'){zoom=Math.min(200,zoom+25);render();return;}
    if(action==='focus-variant'){j.selectedVariant=btn.dataset.variant;changed(false);render();return;}
    if(action==='ink-count'){
      const n=Number(btn.dataset.count);
      if(!isEngraving(j)&&[1,2].includes(n)&&n!==j.inkCount){setInkCount(j,n);afterInkEdit('[data-action="ink-count"]',el=>+el.dataset.count===n);}return;
    }
    if(action==='studio-ink-preset'){
      const {variant='',ink:value,index}=btn.dataset,i=Number(index);
      if(view!=='editor'||step!==3||!INKS.some(c=>c.id===value)||(!j.sameInk&&(!activeVariants(j).some(v=>v.id===variant)||variant!==(activeVariants(j).find(v=>v.id===j.selectedVariant)||activeVariants(j)[0])?.id)))return;
      if(setPrintInk(j,variant,i,value))afterInkEdit('[data-action="studio-ink-preset"]',el=>el.dataset.variant===variant&&+el.dataset.index===i&&el.dataset.ink===value);
      return;
    }
    if(action==='save-pantone'){
      const wrap=btn.closest('.custom-ink'),i=Number(btn.dataset.index),v=btn.dataset.variant;
      const id=customPantoneId(wrap?.querySelector('[data-pantone-code]')?.value,wrap?.querySelector('[data-pantone-hex]')?.value.trim());
      if(!id){notify('ระบุรหัส Pantone ให้ครบ เช่น 186 C หรือ 186 U และใช้ HEX 6 หลักถ้าต้องการสีบนจอ',true);return;}
      if(!setPrintInk(j,v||'',i,id))return;
      afterInkEdit(v?'[data-variant-ink]':'[data-shared-ink]',el=>v?el.dataset.variantInk===v&&+el.dataset.inkIndex===i:+el.dataset.sharedInk===i);
      notify('บันทึกรหัส '+ink(id).name+' แล้ว');return;
    }
    if(action==='edit-variant'){j.editingVariant=j.editingVariant===btn.dataset.variant?null:btn.dataset.variant;render();return;}
    if(action==='reset-position'){j.offsetX=0;j.offsetY=0;delete j.penPlacement;delete j.autoPrintArea;afterCritical();return;}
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
      if(!canExportProduction(j)){step=4;render();notify(preflight(j).find(i=>i.level==='block')?.text||'ไม่มี Artwork สำหรับส่งออก',true);return;}
      if(action==='prod-svg')exportSvg(j);else exportProductionZip(j);
      notify('ดาวน์โหลดไฟล์สำหรับ Prepress Review แล้ว (ยังต้องตรวจโรงงาน)');return;
    }
  }catch(err){console.error(err);notify(err.message||'ไม่สามารถทำรายการได้',true);}
});
app.addEventListener('input',ev=>{
  const t=ev.target,j=job();
  if(t.matches('[data-roster-input="names"]')&&view==='roster'){editRoster(j,'names',t.value);return;}
  if(t.matches('[data-department-input]')){
    const draft=departmentDrafts.get(j);
    if(draft)draft[t.dataset.departmentInput]=t.value;
    return;
  }
  if(t.matches('[data-field]')){j[t.dataset.field]=t.value;changed(false);refreshBirdGuide();return;}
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
function logoDropAllowed(){return view==='editor'&&step===3&&!otherEditorActive()&&artworkMode(job())!=='text'&&!artworkPreviewOpen&&!languageDialogOpen;}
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
    initializeLogoInks(j,logo);normalizePlacement(j);changed(true);message='อัปโหลดโลโก้แล้ว: '+file.name+(logo.originalFormat==='ai'?' · ใช้ดูแบบเท่านั้น':logo.vector?' · ตรวจพบ '+logo.palette.length+' สีต้นฉบับ':'');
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
app.addEventListener('focusout',ev=>{
  if(!ev.target.matches('[data-department-input]')||ev.relatedTarget?.matches?.('[data-department-input],[data-department-code]'))return;
  completeOtherDepartment(job());
});
app.addEventListener('load',ev=>{if(ev.target?.matches?.('[data-sticker-photo]')){syncPenPhotoFrames();refreshAutoArea();refreshPenQuality();refreshBirdGuide();}},true);
app.addEventListener('toggle',ev=>{if(ev.target?.matches?.('[data-quality-scope="pen"]')&&ev.target.open)refreshPenQuality();},true);
app.addEventListener('change',async ev=>{
  if(ev.target.name==='executive-user-metric'&&view==='reports'&&reportAccess()){
    const v=ev.target.value;if(['jobs','artworks','revisions','exports','activeSeconds'].includes(v)){reportUserMetric=v;render();}
    return;
  }
  const reportForm=ev.target.closest?.('#executive-filter');
  if(reportForm){
    const fields=reportForm.elements,name=ev.target.name;
    if(name==='year'||name==='month'){
      if(name==='year'&&fields.month.value==='custom')fields.month.value='all';
      const range=reportPeriod(fields.year.value,fields.month.value);
      if(range){fields.from.value=range.from;fields.to.value=range.to;}
    }else if(name==='from'||name==='to'){
      fields.month.value='custom';
      const year=fields.from.value.slice(0,4);
      if([...fields.year.options].some(o=>o.value===year))fields.year.value=year;
    }
    return;
  }
  if(ev.target.matches?.('[data-quality-guide],[data-quality-squint]')&&ev.target.closest('[data-quality-scope="pen"]')){
    const canvas=document.querySelector('.studio-canvas');
    canvas?.classList.toggle(ev.target.matches('[data-quality-guide]')?'show-quality-guide':'show-quality-squint',ev.target.checked);return;
  }
  const t=ev.target,j=job();
  try{
    if(t.matches('[data-artwork-mode]')){
      const current=artworkMode(j),next=t.value;
      if(current===next||!['logo','text','both'].includes(next))return;
      if(next==='logo'){
        j.savedTextOutline=j.logo.vector?j.logo:null;
        j.logo=j.savedLogo||newJob().logo;
      }else if(current==='logo'){
        j.savedLogo=j.logo;
        j.logo=j.savedTextOutline||draftText(j.textArtwork);
      }
      j.layoutMode=next;normalizePlacement(j);afterCritical();
      document.querySelector('[data-artwork-mode]')?.focus({preventScroll:true});return;
    }
    if(t.matches('[data-department-code]')){
      const entries=departmentCodes(addedDepartments);
      if(t.value===OTHER_DEPARTMENT){
        const code=String(j.departmentCode??'').trim();
        const isLegacy=code&&!entries.has(code);
        departmentDrafts.set(j,{code:isLegacy?code:'',name:isLegacy?(j.departmentName||''):''});
        render();document.getElementById('department-other-code')?.focus();return;
      }
      departmentDrafts.delete(j);
      if(!t.value||entries.has(t.value)){
        j.departmentCode=t.value;j.departmentName=entries.get(t.value)||'';changed(false);
      }
      render();document.getElementById('department-code')?.focus({preventScroll:true});return;
    }
    if(t.matches('[data-print-side]')){
      if(!t.checked||!PRINT_SIDE_OPTIONS.some(o=>o.value===t.value)||printSide(j)===t.value)return;
      const focus=t.id;j.printSide=t.value;delete j.autoPrintArea;j.printLocationId=t.value==='standard'?'barrel-standard':'barrel';j.ackNotes=false;
      normalizePlacement(j);afterCritical();document.getElementById(focus)?.focus?.({preventScroll:true});return;
    }
    if(t.matches('[data-sticker-handling]')){
      if(!STICKER_HANDLING_OPTIONS.some(o=>o.value===t.value)||stickerHandling(j)===t.value)return;
      j.stickerHandling=t.value;j.ackNotes=false;afterCritical();
      document.querySelector('#sticker-handling')?.focus({preventScroll:true});return;
    }
    if(t.matches('[data-roster-input="weight"]')&&view==='roster'){
      if([400,500,700].includes(+t.value)){editRoster(j,'weight',+t.value);render();}return;
    }
    if(t.matches('[data-production-method]')){
      if(t.value==='Folder'){j.artworkType='folder';step=1;artworkPreviewOpen=false;pendingBrand='';persist();render();window.scrollTo?.(0,0);return;}
      if(t.value==='Sleeve'){
        j.artworkType='sleeve';step=1;artworkPreviewOpen=false;
        const brand=BRANDS.find(entry=>entry.name===pendingBrand);
        adoptLegacySleeve(j,persist,brand?.id);
        render();window.scrollTo?.(0,0);return;
      }
      if(!PRODUCTION_METHODS.includes(t.value))return;
      const wasSleeve=j.artworkType==='sleeve'||j.artworkType==='folder';
      if(wasSleeve){j.artworkType='pen';step=1;}
      if(setProductionMethod(j,t.value)){normalizePlacement(j);afterCritical();}
      else if(wasSleeve){persist();render();}
      document.querySelector('[data-production-method]')?.focus({preventScroll:true});
      return;
    }
    if(t.matches('[data-product-brand]')){
      pendingBrand=t.value===PRODUCT.brand?'':t.value;
      render();document.querySelector('[data-product-brand]')?.focus({preventScroll:true});return;
    }
    if(t.matches('[data-product]')){const p=productCatalog().find(p=>p.id===t.value);if(p&&p.brand===(pendingBrand||PRODUCT.brand)){applyProductToJob(j,p);pendingBrand='';changed(false);render();document.querySelector('[data-product]')?.focus({preventScroll:true});}return;}
    if(t.matches('[data-print-location]')){
      if(t.value!=='barrel'&&!profilesFor(PRODUCT).some(p=>p.locationId===t.value))return;
      j.printLocationId=t.value;j.offsetX=0;j.offsetY=0;delete j.penPlacement;delete j.autoPrintArea;normalizePlacement(j);afterCritical();return;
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
    if(t.matches('[data-font-weight]')){
      updateText(j,'weight',t.value);
      normalizePlacement(j);render();
      document.querySelector('[data-font-weight]')?.focus({preventScroll:true});return;
    }
    if(t.matches('#outline-font-file')){
      const file=t.files?.[0];if(!file)return;
      t.value='';
      const currentView=view;
      notify('กำลังเพิ่มฟอนต์…');
      const id=await addArtworkFont(file);
      if(job()!==j||view!==currentView)return;
      chooseArtworkFont(j,id,currentView==='roster'?'roster':'text');
      notify('เพิ่ม '+artworkFontName(id)+' ไว้ในเบราว์เซอร์นี้แล้ว');return;
    }
    if(t.matches('#catalog-import-file')){
      if(!localCatalogAccess())return;
      const scopeAtStart=demoWorkspace;
      const f=t.files?.[0];if(!f)return;if(f.size>5_000_000)throw Error('Catalog ใหญ่เกิน 5 MB');
      const data=JSON.parse(await f.text());if(data.app!=='SCCUSTOM-CATALOG'||!Array.isArray(data.products))throw Error('ไม่ใช่ Catalog SCCUSTOM');
      if(!localCatalogAccess()||scopeAtStart!==demoWorkspace)throw Error('สิทธิ์หรือโหมดการใช้งานเปลี่ยนแล้ว');data.products.forEach(p=>{if(!CATALOG_BRANDS.some(b=>b.name===p.brand)||!p.variants?.length||!Number.isFinite(+p.printWidthMm)||!Number.isFinite(+p.printHeightMm))throw Error('Product Master บางรายการไม่ถูกต้อง');saveProductMaster(p);});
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
      jobs.unshift({...newJob(),...obj,id:newJob().id,analyticsJobKey:undefined,status:'Draft',customerApproved:false,approvedAt:null,ackNotes:false});jobIndex=0;activateJobProduct(job());pendingBrand='';persist();view='editor';step=1;render();notify('Import Project สำเร็จ (สถานะอนุมัติถูกรีเซ็ต)');return;
    }
    if(t.matches('[data-raster-logo-mode]')){
      if(!isEngraving(j)&&rasterLogoAsset(j)&&RASTER_LOGO_MODES.includes(t.value)){
        j.rasterLogoMode=t.value;afterInkEdit('[data-raster-logo-mode]');
      }return;
    }
    if(t.matches('[data-source-ink]')){
      const key=t.dataset.sourceInk,slot=t.value===''?null:Number(t.value);
      if(!isEngraving(j)&&inkAssignmentStatus(j).groups.some(g=>g.key===key)&&(slot===null||(Number.isInteger(slot)&&slot>=0&&slot<j.inkCount))){
        j.inkAssignments={...j.inkAssignments,[key]:slot};afterInkEdit('[data-source-ink]',el=>el.dataset.sourceInk===key);
      }return;
    }
    if(t.matches('[name="inkmode"]')){
      if(isEngraving(j)||!['same','custom'].includes(t.value)||j.sameInk===(t.value==='same'))return;
      j.sameInk=t.value==='same';afterInkEdit('[name="inkmode"]',el=>el.value===t.value);return;
    }
    if(t.matches('[data-variant-toggle]')){
      const id=t.dataset.variantToggle;
      if(!j.variants[id])return;
      j.variants[id].enabled=t.checked;
      if(!j.variants[j.selectedVariant]?.enabled)j.selectedVariant=activeVariants(j)[0]?.id||PRODUCT.variants[0].id;
      afterCritical();
      [...(document.querySelectorAll?.('[data-variant-toggle]')||[])].find(el=>el.dataset.variantToggle===id)?.focus({preventScroll:true});return;
    }
    if(t.matches('#select-all-variants')){Object.values(j.variants).forEach(v=>v.enabled=t.checked);afterCritical();document.querySelector('#select-all-variants')?.focus({preventScroll:true});return;}
    if(t.matches('[data-qty]')){j.variants[t.dataset.qty].qty=Math.max(0,Math.floor(Number(t.value)||0));afterCritical();return;}
    if(t.matches('[data-shared-ink]')){
      const i=Number(t.dataset.sharedInk);
      if(setPrintInk(j,'',i,t.value))afterInkEdit('[data-shared-ink]',el=>+el.dataset.sharedInk===i);
      return;
    }
    if(t.matches('[data-variant-ink]')){
      const v=t.dataset.variantInk,i=Number(t.dataset.inkIndex);
      if(setPrintInk(j,v,i,t.value))afterInkEdit('[data-variant-ink]',el=>el.dataset.variantInk===v&&+el.dataset.inkIndex===i);
      return;
    }
    if(t.matches('[data-offset]')){j[t.dataset.offset]=Number(t.value)||0;normalizePlacement(j);afterCritical();return;}
    if(t.matches('[data-focus-select]')){
      if(!activeVariants(j).some(v=>v.id===t.value)||j.selectedVariant===t.value)return;
      const scroll=document.querySelector('.studio-inspector')?.scrollTop;
      j.selectedVariant=t.value;changed(false);render();
      const panel=document.querySelector('.studio-inspector');
      if(panel&&Number.isFinite(scroll))panel.scrollTop=scroll;
      document.querySelector('[data-focus-select]')?.focus?.({preventScroll:true});return;
    }
    if(t.matches('[data-ack]')){j.ackNotes=t.checked;changed(false);render();return;}
    if(t.matches('[data-approved]')){if(t.checked&&!j.ackNotes){render();notify('กรุณาอ่านและรับทราบข้อควรระวังก่อนบันทึกการอนุมัติ',true);return;}if(t.checked&&rasterLogoAsset(j)&&!RASTER_LOGO_MODES.includes(j.rasterLogoMode))j.rasterLogoMode=rasterLogoMode(j);j.customerApproved=t.checked;j.approvalLayoutKey=t.checked?layoutFingerprint(j,PRODUCT):null;j.approvedAt=t.checked?new Date().toISOString():null;j.status=t.checked?'Approved':'Draft';if(t.checked&&googleProfile())getAnalyticsJobKey(j);changed(false);flushWork();recordOperational(j,t.checked?'job.approved':'job.reopened');render();return;}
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
  refreshStudioSave();refreshBirdGuide();
  const stageStatus=document.querySelector('[data-studio-status]');
  if(stageStatus){const html=studioStatusMarkup(j);if(stageStatus.dataset.liveMarkup!==html){stageStatus.dataset.liveMarkup=html;stageStatus.innerHTML=html;}}
  document.querySelectorAll('.artboard-frame,.physical-artwork').forEach(el=>el.dataset.lightArtwork=String(artworkNeedsContrast(j,found.id)));
  const board=document.querySelector('#artboard-image');if(board)board.src=svgDataUri(artworkSvg(j,found.id,-1,{guides:true}));
  for(const mark of document.querySelectorAll('.large-product .pen-mark,.physical-pen .pen-mark,.studio-ink-mobile-preview .pen-mark')){
    mark.src=svgDataUri(artworkSvg(j,found.id));
  }
  const physicalImage=document.querySelector('#physical-artboard-image');if(physicalImage)physicalImage.src=svgDataUri(artworkSvg(j,found.id));
  const p=position(j);
  syncPenPhotoFrames();refreshAutoArea(false);updateLineMeasurements();refreshPenQuality();
  document.querySelectorAll('[data-composition-size]').forEach(el=>{el.textContent=p.width.toFixed(2)+' × '+p.height.toFixed(2)+' มม.';});
  document.querySelectorAll('[data-offset]').forEach(el=>{el.value=el.dataset.offset==='offsetX'?p.offsetX:p.offsetY;});
  const status=document.querySelector('[data-outline-status]');
  if(status)status.textContent=textOutlineStatus(j);
  const retry=document.querySelector('[data-action="apply-catalog-font"]');
  if(retry)retry.hidden=!(j.textArtwork?.customFont||outlineStates.get(j)?.retry);
  const sample=document.querySelector('.font-sample');if(sample){sample.innerHTML=fontSample(j.textArtwork,j.logo);sample.style.color=isEngraving(j)?'#505a67':ink(variantInks(j,found.id)[sourceInkSlot(j,'text',null,j.logo)]).hex;sample.dataset.lightArtwork=String(artworkNeedsContrast(j,found.id));}
}
let drag=null;
app.addEventListener('pointerdown',ev=>{
  const area=ev.target.closest('[data-drag-area]');if(!area||!job().logo||ev.button!==0||!area.getBoundingClientRect().width)return;
  const rect=area.getBoundingClientRect(),p=position(job()),free=area.dataset.dragArea==='pen';
  const photo=free?area.closest('.pen-preview')?.querySelector('.pen-photo'):null,geometry=photo?photoGeometry(photo):null;
  if(free&&!geometry)return;
  drag={id:ev.pointerId,startX:ev.clientX,startY:ev.clientY,ox:p.offsetX,oy:p.offsetY,width:rect.width,height:rect.height,outerWidth:p.safe.outerWidth,outerHeight:p.safe.outerHeight,area,free,geometry,start:penPlacement(job())};
  area.setPointerCapture(ev.pointerId);area.classList.add('is-dragging');ev.preventDefault();
});
app.addEventListener('pointermove',ev=>{
  if(!drag||drag.id!==ev.pointerId)return;
  const j=job(),dx=ev.clientX-drag.startX,dy=ev.clientY-drag.startY;
  if(drag.free)j.penPlacement=dragPenPlacement(drag.start,dx,dy,drag.geometry.width,drag.geometry.height,PRODUCT.lengthMm);
  else{
    j.offsetX=roundMm(drag.ox+dx/Math.max(1,drag.width)*drag.outerWidth);
    j.offsetY=roundMm(drag.oy+dy/Math.max(1,drag.height)*drag.outerHeight);
    normalizePlacement(j);
  }
  updateLive();
});
app.addEventListener('pointerup',ev=>{if(!drag||drag.id!==ev.pointerId)return;drag.area.classList.remove('is-dragging');drag=null;normalizePlacement(job());refreshAutoArea(false);afterCritical();});
app.addEventListener('pointercancel',ev=>{
  if(!drag||drag.id!==ev.pointerId)return;
  if(drag.free)job().penPlacement=drag.start;else{job().offsetX=drag.ox;job().offsetY=drag.oy;}
  drag.area.classList.remove('is-dragging');drag=null;updateLive();persist();
});
function onScaleViewport(){syncPenPhotoFrames();if(checkScale()&&view==='editor'&&step===3&&studioMode==='physical')render();}
window.addEventListener?.('resize',onScaleViewport);
window.addEventListener?.('popstate',()=>{const next=routeFromLocation(),pending=!!deferredAdminView;deferredAdminView='';if(next===view&&!pending)return;restoringHistory=true;try{artworkPreviewOpen=false;languageDialogOpen=false;view=next;render();if(view==='reports'&&reportAccess())void refreshExecutiveReport();}finally{restoringHistory=false;}});
window.visualViewport?.addEventListener?.('resize',onScaleViewport);
// Show the functional workspace immediately; optional brand-logo checks cannot hold the splash.
render();
warmBarcodezy();if(googleProfile()&&rememberedEntry()==='google'){const signedEmail=googleProfile()?.email;void prepareCompanySsoIdentity(signedEmail).then(()=>{if(googleProfile()?.email===signedEmail&&companySsoEnabled()&&companyBarcodeEligible()){render();beginBarcodeAfterLogin();}});queueAnalytics('workspace.open');void verifyHubRole();void flushAnalytics();}
if(guestDemo()&&view==='reports')void refreshExecutiveReport();
if(typeof window.setInterval==='function'){
  window.setInterval(analyticsTick,30000);
  app.addEventListener('pointerdown',markWork);app.addEventListener('input',markWork);
}
window.addEventListener?.('sccustom:export-audit',event=>{
  const audit=event.detail;if(!audit||!audit.auditId||['project-json','catalog-json'].includes(audit.format))return;
  const matches=jobs.filter(j=>j.id===audit.jobId);
  const target=audit.analyticsJobKey?matches.find(j=>j.analyticsJobKey===audit.analyticsJobKey):matches.length===1?matches[0]:null;
  if(!target||demoWorkspace||guestDemo()||!googleProfile())return;
  if(!target.analyticsJobKey){getAnalyticsJobKey(target);if(!persist())return;}
  flushWork();recordOperational(target,'artwork.export',{format:audit.format,exportId:audit.auditId});
});
window.addEventListener?.('focus',()=>{if(googleProfile()&&restoreHubCredential()&&rememberedEntry()==='google')void verifyHubRole();else if(verifiedHubRole&&!restoreHubCredential()){resetVerifiedRole();render();}});
void restoreArtworkFonts().then(()=>{
  if(view==='roster'||(view==='editor'&&step===3&&artworkMode(job())!=='logo'))render();
}).catch(()=>{});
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
  if(ev.key==='Escape'){
    const menu=app.querySelector?.('[data-ai-assist][open]');
    if(menu){ev.preventDefault();menu.open=false;menu.querySelector('summary')?.focus();return;}
  }
  if(ev.key==='Enter'&&!ev.isComposing&&ev.target?.matches?.('[data-department-input]')){
    ev.preventDefault();completeOtherDepartment(job(),true);return;
  }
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

