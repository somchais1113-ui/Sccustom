const STORAGE_KEY='sccustom-department-codes-v1';
const FORMAT='SCCUSTOM-DEPARTMENT-CODES';
let catalog=new Map();

function parseDepartmentCodes(text){
  let data;
  try{data=JSON.parse(text);}catch{throw Error('อ่านไฟล์รหัสแผนกไม่ได้ กรุณาเลือกไฟล์ JSON ที่ถูกต้อง');}
  if(data?.app!==FORMAT||!Array.isArray(data.departments)||!data.departments.length){
    throw Error('กรุณาเลือกไฟล์รายการรหัสแผนกของ SCCUSTOM');
  }
  const entries=new Map();
  for(const entry of data.departments){
    const code=entry?.code, name=typeof entry?.name==='string'?entry.name.trim():'';
    if(typeof code!=='string'||!/^\d{7}$/.test(code)||!name||name.length>160||entries.has(code)){
      throw Error('รายการรหัสแผนกมีข้อมูลไม่ครบหรือรหัสซ้ำ');
    }
    entries.set(code,name);
  }
  return entries;
}

try{
  const saved=localStorage.getItem(STORAGE_KEY);
  if(saved)catalog=parseDepartmentCodes(saved);
}catch{/* Manual department entry is available if storage cannot be read. */}

export function departmentCodes(){return catalog;}

export function importDepartmentCodes(text){
  const entries=parseDepartmentCodes(text);
  try{localStorage.setItem(STORAGE_KEY,text);}
  catch{throw Error('บันทึกรหัสแผนกในเบราว์เซอร์นี้ไม่ได้');}
  catalog=entries;
  return entries.size;
}
