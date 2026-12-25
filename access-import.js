// Phase 01 import contract. No database writes in this module.
export const columns=['Employee_ID','Full_Name','Email','Department','Role','Status','My_Jobs','Inventory','Reports'];
export const roles=['Sales','Designer','Manager','Employee','Admin'];
export const permissions=['Default','Allow','Deny'];
export function validateRows(rows,existing=[],owner=false){
 const ids=new Set(),emails=new Set();
 return rows.map((raw,index)=>{
 const r=Object.fromEntries(columns.map(k=>[k,String(raw[k]??'').trim()]));
 r.Email=r.Email.toLowerCase();r.Status=r.Status||'active';
 const errors=[];
 if(!r.Employee_ID||!r.Full_Name||!r.Department)errors.push('Missing employee ID, name or department');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.Email))errors.push('Invalid email');
 if(!roles.includes(r.Role)||(!owner&&r.Role==='Admin'))errors.push('Role not permitted');
 if(!['active','disabled'].includes(r.Status))errors.push('Invalid status');
 for(const k of columns.slice(6)){r[k]=r[k]||'Default';if(!permissions.includes(r[k]))errors.push('Invalid '+k);}
 if(ids.has(r.Employee_ID)||emails.has(r.Email))errors.push('Duplicate in import');
 ids.add(r.Employee_ID);emails.add(r.Email);
 const match=existing.find(m=>String(m.email).toLowerCase()===r.Email);
 const idMatch=existing.find(m=>String(m.employeeId||'')===r.Employee_ID);
 if(match?.protected||(!owner&&match?.role==='Admin'))errors.push('Protected member');
 if(idMatch&&idMatch!==match)errors.push('Employee ID already assigned');
 if(match?.employeeId&&String(match.employeeId)!==r.Employee_ID)errors.push('Employee ID mismatch');
 return {row:index+2,data:r,action:match?'update':'add',errors};
 });
}
export function parseCSV(input){
 const s=input.replace(/^\uFEFF/,'');let rows=[],row=[],v='',quoted=false;
 for(let i=0;i<s.length;i++){const c=s[i];if(quoted){if(c==='"'){if(s[i+1]==='"'){v+='"';i++;}else quoted=false;}else v+=c;}else if(c==='"'&&v==='')quoted=true;else if(c===','){row.push(v);v='';}else if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;row.push(v);rows.push(row);row=[];v='';}else v+=c;}
 if(quoted)throw Error('Unclosed CSV quote');if(v||row.length){row.push(v);rows.push(row);}
 const head=rows.shift()||[];if(columns.some(k=>!head.includes(k))||new Set(head).size!==head.length)throw Error('Invalid template columns');
 return rows.filter(r=>r.some(Boolean)).map(r=>{if(r.length!==head.length)throw Error('Invalid column count');return Object.fromEntries(head.map((k,i)=>[k,r[i]]));});
}
export const templateCSV=()=> '\uFEFF'+columns.join(',')+'\r\n';
