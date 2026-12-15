const LEGACY_STORAGE_KEY='sccustom-department-codes-v1';
const STANDARD_DEPARTMENTS = [
  ["1214022", "CROSS MARKETING EXPENSE"],
  ["1214023", "ARTIFACT MARKETING EXPENSE"],
  ["1000050", "DHAS 119th Anniversary Project"],
  ["1342010", "Diamond Sales Management Dept."],
  ["1342030", "Scintillion Sales SECTION"],
  ["1800020", "FACTORY MGMNT. DEPT."],
  ["1022010", "OFF.OF BUS.PLANNING SR.EX.DIR."],
  ["1214021", "SHEAFFER MARKETING EXPENSE"],
  ["1311042", "TIK TOK - DHAS OFFICIAL STORE- Master Art"],
  ["1311043", "TIK TOK - DHAS OFFICIAL STORE- Quantum"],
  ["1311044", "TIK TOK - DHAS OFFICIAL STORE- Renaissance"],
  ["1311045", "FACEBOOK - DHAS OFFICIAL STORE"],
  ["1311046", "THIS SHOP - DHAS OFFICIAL STORE"],
  ["1620010", "HAPPILY.AI MGMNT. BU"],
  ["1141030", "R/M PURCHASING SECT."],
  ["1311023", "LAZADA - Tools Official Store"],
  ["1311030", "SHOPEE SECTION"],
  ["1311031", "SHOPEE - DHAS OFFICIAL STORE"],
  ["1311032", "SHOPEE - STATIONERYMINE"],
  ["1311033", "SHOPEE - Tools Official Store"],
  ["1311040", "SOCIAL COMMERCE SECTION"],
  ["1311041", "TIK TOK - DHAS OFFICIAL STORE - Elephant"],
  ["1131020", "HQ ADMIN. & MAINTENANCE SECTI"],
  ["1231010", "Office Supplies Sales Management Dept."],
  ["1811020", "FAC PRODUCTION PLANNING SECT."],
  ["1311010", "Local e-Marketplace Dept."],
  ["1311020", "LAZADA SECTION"],
  ["1311021", "LAZADA - DHAS OFFICIAL STORE"],
  ["1311022", "LAZADA - STATIONERYMINE"],
  ["1621030", "DESIGN TEAM SECTION"],
  ["1111060", "FAC PERSONNEL SECTION"],
  ["1810020", "SAFETY & ENVIRONMENT SECTION"],
  ["1724050", "3 PL DELIVERY CDC SECTION (DHAS Logistics-HQ)"],
  ["1113020", "HQ HR DEVELOPMENT SECTION"],
  ["1113030", "DC HR DEVELOPMENT SECTION"],
  ["1113040", "FAC HR DEVELOPMENT SECTION"],
  ["1243023", "SMART- Victory Monument"],
  ["1011010", "CHIEF EXECUTIVE OFFICER DIV."],
  ["1214020", "HIGH VALUE PRODUCT MKT SECTION"],
  ["1510020", "EXPORT SALES SECTION"],
  ["1520030", "AEC MARKETING SECT"],
  ["1621010", "BUSINESS TEAM DEPT"],
  ["1621020", "BUSINESS TEAM SECTION"],
  ["1241010", "MODERN TRADE SALES MGMNT. DEPT"],
  ["1241020", "MODERN TRADE MARKETING SECTION"],
  ["1242010", "MTT Sales Development Dept."],
  ["1242020", "MTT Sales Development Sect."],
  ["1243020", "SMART SALE & SERVICE SECT."],
  ["1243021", "SMART- Dan's Happy Square"],
  ["1243022", "SMART-SIAMSCAPE SALE UNIT"],
  ["1232071", "Art Supplier CENTER&EAST Unit"],
  ["1232072", "Art Supplier SOUTH Unit"],
  ["1232073", "Art Supplier SPECIAL AREA"],
  ["1233010", "Writing Supply SALES MANAGEMENT DEPT."],
  ["1233020", "Writing Supply BKK SALES AREA SECTION"],
  ["1240010", "MT & MTT & Modern Retailing Management BU"],
  ["1240020", "MT & MTT & Modern Retailing Management DEPT"],
  ["1232030", "Master Art BKK Sales SECTION"],
  ["1232040", "Art Supplier UP-CT NORTH & NORTHEASTERN SECTION"],
  ["1232041", "Art Supplier North Unit"],
  ["1232042", "Art Supplier Northeastern Unit"],
  ["1232050", "RENAISSANCE BKK & Art Supplier CEN&EAST&SOUTH SALES MGMNT. DEPT."],
  ["1232060", "Renaissance BKK Sales SECTION"],
  ["1232070", "Art Supplier CEN&EAST&SOUTH SECTION"],
  ["1231061", "OFFICE SUPPLY NORTH"],
  ["1231062", "OFFICE SUPPLY NORTHEASTERN"],
  ["1231070", "Office Supplies CEN&EAS&SOUTH SALES DEPT."],
  ["1231080", "ELEPT.UP-CT.SALES UNIT-CEN&EAS SECTION"],
  ["1231090", "ELEPT.UP-CT.SALES UNIT-SOUTH SECTION"],
  ["1232010", "Art Supplies Sales Management Dept."],
  ["1232020", "MASTER ART BKK & Art supplier N & NE SALES MGMNT. DEPT."],
  ["1216010", "Trade Marketing & Data Analyst Management Dept."],
  ["1216020", "Trade Marketing & Data Analyst Section"],
  ["1231020", "ELEPHANT BKK SALES DEPT."],
  ["1231030", "ELEPHANT BKK SALES SECTION"],
  ["1231040", "ELEN&UNI BKK & OFFICE SUPPLY-N&NE SALES MGMN DEPT."],
  ["1231050", "ELEN&UNI BRAND BKK SECTION"],
  ["1231060", "OFFICE SUPPLY-N&NE SECTION"],
  ["1213020", "WRITING-PEN MARKETING SECTION"],
  ["1215010", "DIGITAL MARKETING & PRODUCTION MGMNT.DEPT."],
  ["1215019", "DIGITAL MARKETING & PRODUCTIO EXP. (all product)"],
  ["1215020", "DIGITAL MARKETING COMMU. SECT."],
  ["1215060", "DHS CREATIVE ADVERTISING SECT."],
  ["1215070", "Graphic Designer - Stationery & Office Supplies SECT."],
  ["1215080", "Graphic Designer - Art Supplies SECT."],
  ["1009090", "OFFICE OF DIRECTOR (TY)"],
  ["1022020", "TQA/ISO SECTION"],
  ["1211010", "ELEPHANT MARKETING MGMNT. DEPT"],
  ["1211020", "ELEPHANT MARKETING SECTION"],
  ["1212010", "ART SUPPLY MARKETING MGMNT. DE"],
  ["1212020", "ART MARKETING SECTION"],
  ["1213010", "WRITING INSTRUMENTS MARKETING"],
  ["1009010", "OFFICE OF DIRECTOR (M)"],
  ["1009020", "OFFICE OF DIRECTOR (Y)"],
  ["1009030", "OFFICE OF DIRECTOR (S)"],
  ["1009040", "OFFICE OF DIRECTOR (0)"],
  ["1009050", "OFFICE OF DIRECTOR (YM)"],
  ["1009060", "OFFICE OF DIRECTOR (D)"],
  ["1009070", "OFFICE OF DIRECTOR (TAR)"],
];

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
  }catch{/* The standard list remains available when browser storage cannot be read. */}
  return new Map();
}

export function departmentCodes(additions=[]){
  const entries=new Map(STANDARD_DEPARTMENTS);
  const extra=new Map([...previouslyImportedDepartments(),...additions]);
  for(const [code,name] of [...extra].sort(([a],[b])=>a.localeCompare(b))){
    if(!entries.has(code))entries.set(code,name);
  }
  return entries;
}
