import {HUB_CONFIG} from './config/hub-config.js?v=20261211-session01';
import {createHubClient,validBridgeUrl} from './hub-client.js?v=20261211-isolated01';
import {googleProfile,rememberProfile,signOutProfile,restoreHubCredential,rememberHubCredential,clearHubCredential} from './profile-auth.js?v=20261228-single-login01';
const el=id=>document.getElementById(id);
let token='',client=null,actor=null,writeEnabled=false,members=[],mode='add',epoch=0,busy=false;
function status(message,error=false){el('status').textContent=message;el('status').classList.toggle('error',error);}
function setBusy(value){busy=value;el('save').disabled=value||!writeEnabled;el('add').disabled=value||!writeEnabled;el('members').querySelectorAll('button').forEach(b=>b.disabled=value||!writeEnabled);}
function reset(){epoch++;token='';actor=null;el('admin-access-dot').classList.remove('is-verified');writeEnabled=false;members=[];busy=false;el('members').replaceChildren();el('management').hidden=true;el('editor').hidden=true;el('sign-out').hidden=true;el('sign-in').hidden=false;el('actor').textContent='เข้าสู่ระบบด้วยบัญชี Owner หรือ Admin';setBusy(false);}
function rpc(action,payload={}){if(!token||!client)throw Error('กรุณาเข้าสู่ระบบ Google');return client.request(action,token,payload);}
function cell(row,text){const td=document.createElement('td');if(text!==undefined)td.textContent=text;row.append(td);return td;}
function draw(){const body=el('members');body.replaceChildren();el('count').textContent=members.length+' สมาชิก';
  const q=el('member-search').value.trim().toLowerCase();
  for(const member of members.filter(m=>[m.displayName,m.email,m.employeeId,m.department].some(v=>String(v||'').toLowerCase().includes(q)))){const row=document.createElement('tr'),identity=cell(row),name=document.createElement('b'),email=document.createElement('small');
    name.textContent=member.displayName||member.email;email.textContent=member.email;identity.append(name,email);
    const employee=cell(row),id=document.createElement('b'),dept=document.createElement('small');id.textContent=member.employeeId||'—';dept.textContent=member.department||'—';employee.append(id,dept);
    for(const [value,kind] of [[member.role,''],[member.status,member.status==='active'?'active':'disabled']]){const span=document.createElement('span');span.className='tag '+kind;span.textContent=value;cell(row).append(span);}
    const action=cell(row);
    if(member.protected){action.textContent=member.owner?'Owner':'Protected';}
    else{const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent='แก้ไข';b.disabled=!writeEnabled||busy;b.addEventListener('click',()=>openEditor(member));action.append(b);}
    body.append(row);
  }
  setBusy(busy);
}
async function list(){const current=epoch,data=await rpc('members.list');if(current!==epoch||actor?.role!=='Admin')return;members=data.members||[];writeEnabled=data.writeEnabled===true;el('management').hidden=false;draw();status(writeEnabled?'พร้อมจัดการสมาชิก':'อ่านรายชื่อได้ · ยังไม่ได้เปิดสิทธิ์เขียนสมาชิกใน Apps Script');}
function openEditor(member){if(!writeEnabled||busy||member?.protected)return;mode=member?'update':'add';el('editor-title').textContent=member?'แก้ไขสมาชิก':'เพิ่มสมาชิก';el('email').value=member?.email||'';el('email').readOnly=!!member;el('display-name').value=member?.displayName||'';el('role').querySelector('option[value="Admin"]').disabled=!actor.owner;el('role').value=member?.role||'Sales';el('member-status').value=member?.status==='disabled'?'disabled':'active';el('editor').hidden=false;el('display-name').focus();el('editor').scrollIntoView({block:'nearest'});}
async function onCredential(response){reset();const current=epoch;token=typeof response?.credential==='string'?response.credential:'';status('กำลังตรวจสอบสิทธิ์ Admin…');
  try{const identity=await rpc('auth.me');if(current!==epoch)return;if(identity.role!=='Admin')throw Error('หน้านี้สำหรับ Admin เท่านั้น');actor=identity;el('admin-access-dot').classList.add('is-verified');rememberProfile({email:actor.email,name:actor.displayName||actor.email});rememberHubCredential(token);try{sessionStorage.setItem('sccustom-entry-mode-v1','google');}catch{}el('actor').textContent=(actor.displayName||actor.email)+(actor.owner?' · Owner / Admin':' · Admin');el('sign-in').hidden=true;el('sign-out').hidden=false;await list();}
  catch(error){if(current!==epoch)return;clearHubCredential();reset();status(error.message,true);}
}
el('sign-out').addEventListener('click',()=>{reset();signOutProfile();window.google?.accounts?.id?.disableAutoSelect();status('ออกจากระบบแล้ว');});
el('member-search').addEventListener('input',draw);
el('add').addEventListener('click',()=>openEditor(null));
el('cancel').addEventListener('click',()=>{if(!busy)el('editor').hidden=true;});
el('member-form').addEventListener('submit',async event=>{event.preventDefault();if(!writeEnabled||busy||actor?.role!=='Admin')return;const current=epoch;setBusy(true);
  try{await rpc('members.save',{mode,email:el('email').value,displayName:el('display-name').value,role:el('role').value,status:el('member-status').value});if(current!==epoch)return;el('editor').hidden=true;await list();if(current===epoch)status('บันทึกสมาชิกเรียบร้อย');}
  catch(error){if(current===epoch)status(error.message,true);}finally{if(current===epoch)setBusy(false);}
});
async function start(){if(!validBridgeUrl(HUB_CONFIG.bridgeUrl)||!/^[0-9]+-[a-z0-9-]+\.apps\.googleusercontent\.com$/.test(HUB_CONFIG.googleWebClientId)){status('ยังไม่เชื่อม Central Hub · ต้องตั้งค่า Apps Script และ Google Sign-in ก่อนจัดการสมาชิก',true);return;}
  try{client=createHubClient({bridgeUrl:HUB_CONFIG.bridgeUrl});await client.whenReady();let gsi;for(let i=0;i<80;i++){gsi=window.google?.accounts?.id;if(gsi)break;await new Promise(r=>setTimeout(r,125));}if(!gsi)throw Error('Google Sign-in ไม่พร้อมใช้งาน');gsi.initialize({client_id:HUB_CONFIG.googleWebClientId,callback:onCredential,auto_select:!!googleProfile(),ux_mode:'popup',login_hint:googleProfile()?.email});gsi.renderButton(el('sign-in'),{theme:'outline',size:'large',text:'signin_with'});const saved=restoreHubCredential();if(saved){await onCredential({credential:saved});}else{status('เชื่อม Central Hub แล้ว · กรุณาเข้าสู่ระบบด้วยบัญชี Admin');if(googleProfile())gsi.prompt();}}catch(error){status(error.message,true);}
}
start();
