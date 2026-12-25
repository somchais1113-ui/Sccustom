// Remember display identity separately from short-lived, server-verified Hub credentials.
const USERINFO='https://openidconnect.googleapis.com/v1/userinfo';
const SCOPE='openid email profile';
const PROFILE_KEY='sccustom-display-profile-v2', HUB_KEY='sccustom-hub-credential-v1', PROFILE_CREDENTIAL='sccustom-profile-credential-v1';
function readProfile(){
  try{
    const value=JSON.parse(globalThis.localStorage?.getItem(PROFILE_KEY)||'null');
    if(typeof value?.email!=='string'||!value.email.includes('@')||typeof value.name!=='string')return null;
    return Object.freeze({email:value.email.slice(0,254),name:value.name.slice(0,120)});
  }catch{return null;}
}
let profile=readProfile(),pending=false,epoch=0;
export const googleProfile=()=>profile;
export function rememberProfile(value){
  if(typeof value?.email!=='string'||!value.email.includes('@'))return null;
  profile=Object.freeze({email:value.email.slice(0,254),name:String(value.name||value.email).trim().slice(0,120)});
  try{globalThis.localStorage?.setItem(PROFILE_KEY,JSON.stringify(profile));}catch{}
  return profile;
}
// JWT payload is inspected only to discard expired credentials, never to authorize a role.
// Stored in sessionStorage (survives reload in this tab; not persistent browser storage).
function tokenExpiry(token,now=Date.now()){
  try{
    if(typeof token!=='string'||token.length>4096)return 0;
    const parts=token.split('.');if(parts.length!==3)return 0;
    const claims=JSON.parse(atob(parts[1].replace(/-/g,'+').replace(/_/g,'/')));
    const expiry=Number(claims.exp)*1000;
    return Number.isFinite(expiry)&&expiry>now+5000&&expiry<now+2*60*60*1000?expiry:0;
  }catch{return 0;}
}
export function clearHubCredential(){try{globalThis.sessionStorage?.removeItem(HUB_KEY);}catch{}}
export function restoreHubCredential(){
  try{const token=globalThis.sessionStorage?.getItem(HUB_KEY)||'';if(tokenExpiry(token))return token;}catch{}
  clearHubCredential();return '';
}
export function rememberHubCredential(token){
  clearHubCredential();
  if(!tokenExpiry(token))return false;
  try{globalThis.sessionStorage?.setItem(HUB_KEY,token);return true;}catch{return false;}
}
function clearProfileCredential(){try{globalThis.sessionStorage?.removeItem(PROFILE_CREDENTIAL);}catch{}}
export function restoreProfileCredential(){try{
  const c=JSON.parse(globalThis.sessionStorage?.getItem(PROFILE_CREDENTIAL)||'null');
  if(c?.email===profile?.email&&typeof c.token==='string'&&Number(c.expires)>Date.now()+5000)return c.token;
}catch{}clearProfileCredential();return '';}
export function signOutProfile(){epoch++;profile=null;clearHubCredential();clearProfileCredential();try{globalThis.localStorage?.removeItem(PROFILE_KEY);}catch{}
  globalThis.google?.accounts?.id?.disableAutoSelect?.();
}

export async function signInProfile(clientId){
  if(!/^[0-9]+-[a-z0-9-]+\.apps\.googleusercontent\.com$/.test(clientId||''))throw Error('ต้องตั้งค่า Google OAuth Client ID ของ SCCUSTOM ก่อน');
  const oauth=globalThis.google?.accounts?.oauth2;
  if(!oauth?.initTokenClient)throw Error('Google ยังโหลดไม่พร้อม กรุณาลองอีกครั้ง');
  if(pending)throw Error('กำลังรอ Google ตอบกลับ');
  pending=true;
  const current=++epoch;
  try{
    const credential=await new Promise((resolve,reject)=>{
      const client=oauth.initTokenClient({
        client_id:clientId,scope:SCOPE,include_granted_scopes:false,
        callback:r=>r?.access_token&&!r.error?resolve(r):reject(Error('Google ไม่อนุญาตหรือยกเลิกการเข้าสู่ระบบ')),
        error_callback:()=>reject(Error('เปิดหน้าต่าง Google ไม่สำเร็จหรือถูกยกเลิก')),
      });
      client.requestAccessToken({prompt:'select_account'});
    });
    const token=credential.access_token;
    const r=await fetch(USERINFO,{headers:{Authorization:'Bearer '+token},cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(10000)});
    if(!r.ok)throw Error('ดึงข้อมูลโปรไฟล์ Google ไม่สำเร็จ');
    const u=await r.json();
    if(!u?.sub||u.email_verified!==true||typeof u.email!=='string'||!u.email.trim())throw Error('Google ไม่ได้ยืนยันอีเมลของบัญชีนี้');
    if(current!==epoch)return null;
    clearHubCredential();clearProfileCredential();
    // Short-lived in session storage only; not available to Admin APIs.
    const ttl=Math.min(3600,Number(credential.expires_in)||0);
    if(ttl>0)try{globalThis.sessionStorage?.setItem(PROFILE_CREDENTIAL,JSON.stringify({email:u.email,token,expires:Date.now()+ttl*1000}));}catch{}
    return rememberProfile({email:u.email,name:typeof u.name==='string'&&u.name.trim()?u.name.trim().slice(0,120):u.email});
  }finally{pending=false;}
}

