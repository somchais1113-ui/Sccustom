// SCCUSTOM export provenance. All records are local and do NOT constitute tamper-proof audit evidence.
export const EXPORT_AUDIT_STORAGE='sccustom-export-audit-v1';
export const EXPORT_AUDIT_VERSION=1;
const MAX_EVENTS=200;
function plain(value){return String(value??'').replace(/[^a-zA-Z0-9_.:-]/g,'').slice(0,90);}
function bangkokTime(date){
  const parts=new Intl.DateTimeFormat('en-GB',{
    timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
  }).formatToParts(date);
  const d=Object.fromEntries(parts.map(p=>[p.type,p.value]));
  return `${d.year}-${d.month}-${d.day}T${d.hour}:${d.minute}:${d.second}+07:00`;
}
export function createExportAudit(job,format,{at=new Date(),variantId=null}={}){
  const atUtc=at.toISOString(),atBangkok=bangkokTime(at);
  const randomPart=(typeof crypto!=='undefined'&&typeof crypto.randomUUID==='function'
    ?crypto.randomUUID().slice(0,8):Math.random().toString(36).slice(2,10)).toUpperCase();
  return {
    schema:'sccustom.export.audit.v1',
    auditId:'SCX-'+atUtc.replace(/[-:.TZ]/g,'').slice(0,14)+'-'+randomPart,
    jobId:plain(job?.id)||'UNASSIGNED',
    revision:Number(job?.revision)||0,
    format:plain(format)||'UNKNOWN',
    variantId:variantId===null?null:plain(variantId),
    exportedAtUtc:atUtc,
    exportedAtBangkok:atBangkok,
    timeZone:'Asia/Bangkok',
    approvalRecordedAt:job?.approvedAt||null,
    provenance:'Local application record; not a digital signature or tamper-proof audit log.'
  };
}
export function exportAuditLabel(event){
  return 'Audit '+event.auditId+' · '+event.exportedAtBangkok.replace('T',' ')+' (ICT)';
}
export function exportAuditPayload(event,files=[]){
  return JSON.stringify({
    ...event,
    files,
    verification:'Match jobId, revision and auditId against the exported file. Integrity/authenticity must be verified separately.'
  },null,2)+'\n';
}
export function readExportAuditHistory(){
  try{
    const parsed=JSON.parse(localStorage.getItem(EXPORT_AUDIT_STORAGE)||'[]');
    return Array.isArray(parsed)?parsed.filter(v=>v&&v.schema==='sccustom.export.audit.v1').slice(0,MAX_EVENTS):[];
  }catch(_error){return [];}
}
export function recordExportAudit(event){
  try{
    localStorage.setItem(EXPORT_AUDIT_STORAGE,JSON.stringify([event,...readExportAuditHistory()].slice(0,MAX_EVENTS)));
    return true;
  }catch(_error){return false;}
}
export function embedSvgExportAudit(svg,event){
  const metadata='<metadata id="sccustom-audit" data-audit-id="'+event.auditId+'">'+
    exportAuditPayload(event).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</metadata>';
  if(!/<svg\b[^>]*>/i.test(svg))throw Error('Missing SVG root for export audit metadata');
  return svg.replace(/(<svg\b[^>]*>)/i,(_,root)=>root+metadata);
}
export function auditFileEntries(entries){
  // CRC32 is a transport-error checksum, not a cryptographic tamper seal.
  const table=Array.from({length:256},(_,n)=>{let v=n;for(let k=0;k<8;k++)v=(v&1)?0xEDB88320^(v>>>1):v>>>1;return v>>>0;});
  return entries.map(([name,value])=>{
    const bytes=value instanceof Uint8Array?value:new TextEncoder().encode(value);
    let crc=0xffffffff;for(const b of bytes)crc=table[(crc^b)&255]^(crc>>>8);
    return {name,bytes:bytes.length,crc32:((crc^0xffffffff)>>>0).toString(16).padStart(8,'0')};
  });
}
