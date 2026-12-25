// SCCUSTOM export provenance. All records are local and do NOT constitute tamper-proof audit evidence.
export const EXPORT_AUDIT_STORAGE='sccustom-export-audit-v1';
export const EXPORT_AUDIT_VERSION=1;
const MAX_EVENTS=200;
let demoAuditScope=false;
export function setDemoAuditScope(value){demoAuditScope=value===true;}
const auditStorageKey=()=>demoAuditScope?EXPORT_AUDIT_STORAGE+'-admin-demo':EXPORT_AUDIT_STORAGE;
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
    ...(job?.analyticsJobKey?{analyticsJobKey:plain(job.analyticsJobKey)}:{}),
    revision:Number(job?.revision)||0,
    format:plain(format)||'UNKNOWN',
    variantId:variantId===null?null:plain(variantId),
    exportedAtUtc:atUtc,
    exportedAtBangkok:atBangkok,
    timeZone:'Asia/Bangkok',
    approvalRecordedAt:job?.approvedAt||null,
    provenance:demoAuditScope?'ADMIN DEMO ONLY; not a production record.':'Local application record; not a digital signature or tamper-proof audit log.'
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
    const parsed=JSON.parse(localStorage.getItem(auditStorageKey())||'[]');
    return Array.isArray(parsed)?parsed.filter(v=>v&&v.schema==='sccustom.export.audit.v1').slice(0,MAX_EVENTS):[];
  }catch(_error){return [];}
}
export function recordExportAudit(event){
  try{if(typeof window!=='undefined'&&typeof CustomEvent==='function')window.dispatchEvent?.(new CustomEvent('sccustom:export-audit',{detail:event}));}catch{}
  try{
    localStorage.setItem(auditStorageKey(),JSON.stringify([event,...readExportAuditHistory()].slice(0,MAX_EVENTS)));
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

function putU32(out,offset,value){
  out[offset]=(value>>>24)&255;out[offset+1]=(value>>>16)&255;
  out[offset+2]=(value>>>8)&255;out[offset+3]=value&255;
}
const CRC_TABLE=Array.from({length:256},(_,n)=>{let v=n;for(let k=0;k<8;k++)v=(v&1)?0xEDB88320^(v>>>1):v>>>1;return v>>>0;});
function checksum(bytes){
  let crc=0xffffffff;for(const byte of bytes)crc=CRC_TABLE[(crc^byte)&255]^(crc>>>8);
  return (crc^0xffffffff)>>>0;
}
// Store provenance in PNG tEXt metadata without changing pixel count or print dimensions.
export async function embedPngExportAudit(blob,event){
  const bytes=new Uint8Array(await blob.arrayBuffer());
  const signature=[137,80,78,71,13,10,26,10];
  if(!signature.every((v,i)=>bytes[i]===v))throw Error('Invalid PNG export: cannot embed provenance');
  let i=8;
  while(i+12<=bytes.length){
    const length=((bytes[i]<<24)|(bytes[i+1]<<16)|(bytes[i+2]<<8)|bytes[i+3])>>>0;
    const type=String.fromCharCode(...bytes.slice(i+4,i+8));
    if(type==='IEND'){
      const content=new TextEncoder().encode('SCCUSTOM-AUDIT\\0'+JSON.stringify(event));
      // Convert the separator into NUL for PNG tEXt keyword/text field format.
      const separator='SCCUSTOM-AUDIT'.length;
      if(content[separator]===92){ // literal slash before 0
        const real=new Uint8Array(content.length-1);
        real.set(content.subarray(0,separator));real[separator]=0;
        real.set(content.subarray(separator+2),separator+1);
        const chunk=new Uint8Array(real.length+12);
        putU32(chunk,0,real.length);chunk.set([116,69,88,116],4);chunk.set(real,8);
        putU32(chunk,chunk.length-4,checksum(chunk.subarray(4,chunk.length-4)));
        return new Blob([bytes.subarray(0,i),chunk,bytes.subarray(i)],{type:'image/png'});
      }
      throw Error('PNG audit encoding failed');
    }
    if(length>bytes.length-i-12)break;
    i+=12+length;
  }
  throw Error('Incomplete PNG export: IEND not found');
}
