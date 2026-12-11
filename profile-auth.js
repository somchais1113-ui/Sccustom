// Optional Google display profile only. Never grants Admin or Drive access.
const USERINFO='https://openidconnect.googleapis.com/v1/userinfo';
const SCOPE='openid email profile';
let profile=null,pending=false,epoch=0;
export const googleProfile=()=>profile;
export function signOutProfile(){epoch++;profile=null;}
export async function signInProfile(clientId){
  if(!/^[0-9]+-[a-z0-9-]+\.apps\.googleusercontent\.com$/.test(clientId||''))throw Error('ต้องตั้งค่า Google OAuth Client ID ของ SCCUSTOM ก่อน');
  const oauth=globalThis.google?.accounts?.oauth2;
  if(!oauth?.initTokenClient)throw Error('Google ยังโหลดไม่พร้อม กรุณาลองอีกครั้ง');
  if(pending)throw Error('กำลังรอ Google ตอบกลับ');
  pending=true;
  const current=++epoch;
  try{
    const token=await new Promise((resolve,reject)=>{
      const client=oauth.initTokenClient({
        client_id:clientId,scope:SCOPE,include_granted_scopes:false,
        callback:r=>r?.access_token&&!r.error?resolve(r.access_token):reject(Error('Google ไม่อนุญาตหรือยกเลิกการเข้าสู่ระบบ')),
        error_callback:()=>reject(Error('เปิดหน้าต่าง Google ไม่สำเร็จหรือถูกยกเลิก')),
      });
      client.requestAccessToken({prompt:'select_account'});
    });
    const r=await fetch(USERINFO,{headers:{Authorization:'Bearer '+token},cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(10000)});
    if(!r.ok)throw Error('ดึงข้อมูลโปรไฟล์ Google ไม่สำเร็จ');
    const u=await r.json();
    if(!u?.sub||u.email_verified!==true||typeof u.email!=='string'||!u.email.trim())throw Error('Google ไม่ได้ยืนยันอีเมลของบัญชีนี้');
    if(current!==epoch)return null;
    profile=Object.freeze({email:u.email,name:typeof u.name==='string'&&u.name.trim()?u.name.trim().slice(0,120):u.email});
    return profile;
  }finally{pending=false;}
}
