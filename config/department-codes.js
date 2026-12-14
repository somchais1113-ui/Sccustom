const LEGACY_STORAGE_KEY='sccustom-department-codes-v1';
// Import internal department records locally; the public bundle has no seed.

export function normalizeDepartment(code,name){
  if(typeof code!=='string'||typeof name!=='string')return null;
  const entry=[code.trim(),name.trim()];
  return /^\d{7}$/.test(entry[0])&&entry[1].length>0&&entry[1].length<=160?entry:null;
}

export function savedDepartmentEntries(entries){
  if(!Array.isArray(entries))return new Map();
  const valid=new Map();
  for(const row of entries){
    if(!Array.isArray(row))continue;
    const entry=normalizeDepartment(row[0],row[1]);
    if(entry&&!valid.has(entry[0]))valid.set(...entry);
  }
  return valid;
}

function previouslyImportedDepartments(){
  try{
    const file=JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY)||'null');
    if(file?.app==='SCCUSTOM-DEPARTMENT-CODES'&&Array.isArray(file.departments)){
      return savedDepartmentEntries(file.departments.map(item=>[item?.code,item?.name]));
    }
  }catch{/* Other is available if storage cannot be read. */}
  return new Map();
}

export function departmentCodes(additions=[]){
  const merged=new Map([...previouslyImportedDepartments(),...additions]);
  return new Map([...merged].sort(([a],[b])=>a.localeCompare(b)));
}

function parseDepartmentCodes(text){
  let data;
  try{data=JSON.parse(text);}catch{throw Error('อ่านไฟล์รหัสแผนกไม่ได้ กรุณาเลือกไฟล์ JSON ที่ถูกต้อง');}
  if(data?.app!=='SCCUSTOM-DEPARTMENT-CODES'||!Array.isArray(data.departments)||!data.departments.length){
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


export function importDepartmentCodes(text){
  const entries=parseDepartmentCodes(text);
  try{localStorage.setItem(LEGACY_STORAGE_KEY,text);}
  catch{throw Error('บันทึกรหัสแผนกในเบราว์เซอร์นี้ไม่ได้');}
  return entries.size;
}
