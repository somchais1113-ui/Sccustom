import {HUB_CONFIG} from './config/hub-config.js?v=20261211-session01';
import {createHubClient,validBridgeUrl} from './hub-client.js?v=20261211-isolated01';

const el=id=>document.getElementById(id);
let token='',actor=null,client=null;
function status(message,error=false){
  el('status').textContent=message;
  el('status').classList.toggle('error',error);
}
function controls(enabled){
  el('search').disabled=!enabled;
  el('health').disabled=!enabled;
  el('sign-out').disabled=!enabled;
}
function clearRows(){el('jobs').replaceChildren();}
function showRows(items){
  clearRows();
  const columns=['job_id','customer_name','product_id','status','current_revision','updated_at'];
  for(const item of items){
    const row=document.createElement('tr');
    for(const key of columns){
      const cell=document.createElement('td');
      cell.textContent=String(item[key]??'');
      row.append(cell);
    }
    el('jobs').append(row);
  }
}
function waitForGIS(timeout=10000){
  return new Promise((resolve,reject)=>{
    if(window.google?.accounts?.id){resolve(window.google.accounts.id);return;}
    const start=Date.now(),timer=setInterval(()=>{
      if(window.google?.accounts?.id){clearInterval(timer);resolve(window.google.accounts.id);}
      else if(Date.now()-start>timeout){clearInterval(timer);reject(Error('Google Identity Services ไม่พร้อมใช้งาน'));}
    },120);
  });
}
async function rpc(action,payload={}){
  if(!token)throw Error('กรุณาเข้าสู่ระบบ Google ก่อน');
  return client.request(action,token,payload);
}
async function onGoogleCredential(response){
  // Credential is held in RAM only, never inserted into DOM or localStorage.
  token=typeof response?.credential==='string'?response.credential:'';
  actor=null;controls(false);
  status('กำลังตรวจสอบสิทธิ์กับ Central Hub...');
  try{
    actor=await rpc('auth.me');
    el('actor').textContent=(actor.displayName || actor.email)+' · '+actor.role;
    controls(true);
    status('เข้าสู่ระบบสำเร็จ — อ่านข้อมูลจาก Central Hub ได้');
  }catch(error){
    token='';actor=null;controls(false);
    el('actor').textContent='ไม่ผ่านการตรวจสอบสิทธิ์';
    status(error.message,true);
  }
}
function signOut(){
  token='';actor=null;controls(false);clearRows();
  el('actor').textContent='ยังไม่ได้เข้าสู่ระบบ';
  el('health-result').textContent='ยังไม่ได้ตรวจสอบ';
  if(window.google?.accounts?.id)window.google.accounts.id.disableAutoSelect();
  status('ออกจากระบบแล้ว');
}
async function loadHealth(){
  el('health').disabled=true;
  try{
    const s=await rpc('system.health');
    el('health-result').textContent='Database: '+s.database+' · Projects Drive: '+s.projectsFolder+
      ' · Schema: '+s.schemaVersion+' · Write: '+(s.writeEnabled?'Enabled':'Disabled (Pilot)');
    status('Backend health check ผ่าน');
  }catch(error){status(error.message,true);}
  finally{el('health').disabled=!actor;}
}
async function searchJobs(){
  el('search').disabled=true;
  try {
    const r=await rpc('jobs.list',{query:el('query').value.trim(),limit:25,offset:0});
    showRows(r.jobs||[]);
    status('พบ '+r.total+' งานจาก Central Database · แสดงสูงสุด 25 งาน');
  }catch(error){clearRows();status(error.message,true);}
  finally{el('search').disabled=!actor;}
}
async function start(){
  el('sign-out').addEventListener('click',signOut);
  el('health').addEventListener('click',loadHealth);
  el('search').addEventListener('click',searchJobs);
  el('query').addEventListener('keydown',e=>{if(e.key==='Enter'&&!el('search').disabled)searchJobs();});
  if(!validBridgeUrl(HUB_CONFIG.bridgeUrl) ||
    !/^[0-9]+-[a-z0-9-]+\.apps\.googleusercontent\.com$/.test(HUB_CONFIG.googleWebClientId)){
    status('ยังไม่เปิดใช้งาน Central Hub: Admin ต้อง Deploy Apps Script และตั้งค่า config/hub-config.js ก่อน',true);
    return;
  }
  try{
    client=createHubClient({bridgeUrl:HUB_CONFIG.bridgeUrl});
    const gsi=await waitForGIS();
    gsi.initialize({client_id:HUB_CONFIG.googleWebClientId,
      callback:onGoogleCredential,auto_select:false,ux_mode:'popup'});
    gsi.renderButton(el('sign-in'),{type:'standard',theme:'outline',size:'large',text:'signin_with',width:260});
    status('พร้อมเข้าสู่ระบบด้วยบัญชี Google ที่ได้รับอนุญาต');
  }catch(error){status(error.message,true);}
}
start();

