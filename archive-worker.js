import {zipFile} from './exporter.js';

const maximumUnpacked=100_000_000;
const maximumEntries=3000;
const signature=[0x52,0x61,0x72,0x21,0x1a,0x07];

function zipPath(name,directory){
  const parts=name.replaceAll('\\','/').replace(/\/$/,'').split('/');
  if(parts.some(part=>!part||part==='.'||part==='..'||/[\u0000-\u001f:]/.test(part)))throw Error('ชื่อไฟล์ใน RAR ใช้กับ ZIP ไม่ได้');
  return parts.join('/')+(directory?'/':'');
}

async function convert(data){
  const header=new Uint8Array(data,0,Math.min(data.byteLength,8));
  if(!signature.every((byte,index)=>header[index]===byte))throw Error('ไฟล์นี้ไม่ใช่ RAR ที่รองรับ');
  const [{createExtractorFromData},binary]=await Promise.all([
    import('https://esm.sh/node-unrar-js@2.0.2'),
    fetch('https://cdn.jsdelivr.net/npm/node-unrar-js@2.0.2/esm/js/unrar.wasm'),
  ]);
  if(!binary.ok)throw Error('โหลดตัวอ่าน RAR ไม่สำเร็จ');
  const extractor=await createExtractorFromData({data,wasmBinary:await binary.arrayBuffer()});
  const {arcHeader,fileHeaders}=extractor.getFileList();
  let count=0,size=0,encrypted=arcHeader.flags.headerEncrypted;
  for(const header of fileHeaders){
    count++;
    size+=header.unpSize;
    encrypted||=header.flags.encrypted;
  }
  if(arcHeader.flags.volume)throw Error('รองรับ RAR ไฟล์เดียว กรุณารวมไฟล์แบบหลายพาร์ตก่อน');
  if(encrypted)throw Error('กรุณาใช้ RAR ที่ไม่มีรหัสผ่าน');
  if(!count||count>maximumEntries||!Number.isFinite(size)||size>maximumUnpacked)throw Error('RAR ต้องมีไม่เกิน 3,000 รายการและมีขนาดหลังแตกไฟล์ไม่เกิน 100 MB');
  const entries=new Map();
  for(const {fileHeader,extraction} of extractor.extract().files){
    const {name,flags,unpSize}=fileHeader;
    const path=zipPath(name,flags.directory);
    if(entries.has(path))throw Error('พบรายการไฟล์ชื่อซ้ำใน RAR');
    if(!flags.directory&&(!(extraction instanceof Uint8Array)||extraction.length!==unpSize))throw Error('อ่านข้อมูลจาก RAR ไม่ครบ');
    entries.set(path,flags.directory?new Uint8Array():extraction);
  }
  if(entries.size!==count)throw Error('อ่านรายการจาก RAR ไม่ครบ');
  return zipFile([...entries]);
}

self.onmessage=async ({data})=>{
  try{self.postMessage({blob:await convert(data)});}
  catch(error){
    const reason=String(error.reason||'');
    const message=/PASSWORD/.test(reason)?'กรุณาใช้ RAR ที่ไม่มีรหัสผ่าน'
      :reason?'อ่าน RAR ไม่สำเร็จ กรุณาตรวจว่าไฟล์สมบูรณ์'
        :error.message||'แปลง RAR ไม่สำเร็จ';
    self.postMessage({message});
  }
};
