const SEND_SCOPE='https://www.googleapis.com/auth/gmail.send';
const CRLF='\r\n';

export function isArtworkEmail(value){
  return value.length<=254&&/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(value);
}

export function authorizeArtworkEmail(clientId,emailHint){
  const oauth=globalThis.google?.accounts?.oauth2;
  if(!oauth?.initTokenClient)throw Error('Google ยังโหลดไม่พร้อม กรุณาลองใหม่');
  if(!clientId)throw Error('กรุณาตั้งค่า Google OAuth Client ID ก่อนส่งอีเมล');
  return new Promise((resolve,reject)=>{
    const client=oauth.initTokenClient({
      client_id:clientId,scope:SEND_SCOPE,include_granted_scopes:false,login_hint:emailHint||'',
      callback:result=>{
        if(result?.access_token&&oauth.hasGrantedAllScopes(result,SEND_SCOPE))resolve(result.access_token);
        else if(result?.error==='access_denied')reject(Error('Google ปฏิเสธสิทธิ์ส่งอีเมล หากแอปอยู่ในโหมด Testing ให้เจ้าของโปรเจกต์เพิ่มบัญชี Google ผู้ส่งใน Test users'));
        else reject(Error('Google ยังไม่ได้รับอนุญาตให้ส่งอีเมลจากบัญชีนี้'));
      },
      error_callback:error=>{
        const message=error?.type==='popup_failed_to_open'
          ?'เปิดหน้าต่าง Google ไม่ได้ กรุณาอนุญาตป๊อปอัปหรือดาวน์โหลดอีเมลเป็น .eml'
          :'หน้าต่าง Google ปิดก่อนเชื่อมต่อ หากขึ้น Access blocked ให้ตรวจบัญชีผู้ส่งใน Test users ของโปรเจกต์ Google';
        reject(Error(message));
      },
    });
    client.requestAccessToken({prompt:'select_account'});
  });
}

function base64(bytes){
  let binary='';
  for(let offset=0;offset<bytes.length;offset+=8192){
    binary+=String.fromCharCode(...bytes.subarray(offset,offset+8192));
  }
  return btoa(binary);
}

function mimeBase64(bytes){
  return base64(bytes).match(/.{1,76}/g)?.join(CRLF)||'';
}

export async function artworkEmailMessage({to,subject,body,files,draft=false}){
  if(!isArtworkEmail(to)||/[^\x20-\x7e]/.test(subject)||!files.length)throw Error('ข้อมูลอีเมลหรือไฟล์แนบไม่ถูกต้อง');
  const boundary='SCCUSTOM-'+crypto.randomUUID();
  const encoder=new TextEncoder();
  const attachments=await Promise.all(files.map(async ({blob,name})=>{
    if(!/^[a-z0-9_.-]+$/i.test(name)||!['application/pdf','image/png','image/svg+xml'].includes(blob.type)){
      throw Error('ชื่อไฟล์หรือประเภทไฟล์แนบไม่ถูกต้อง');
    }
    return [
      '--'+boundary,'Content-Type: '+blob.type,'Content-Disposition: attachment; filename="'+name+'"',
      'Content-Transfer-Encoding: base64','',mimeBase64(new Uint8Array(await blob.arrayBuffer())),
    ].join(CRLF);
  }));
  return [
    'To: '+to,'Subject: '+subject,...(draft?['X-Unsent: 1']:[]),
    'MIME-Version: 1.0','Content-Type: multipart/mixed; boundary="'+boundary+'"','',
    '--'+boundary,'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',
    mimeBase64(encoder.encode(body)),...attachments,'--'+boundary+'--','',
  ].join(CRLF);
}

export async function sendArtworkEmail(token,message){
  let response;
  try{
    response=await fetch('https://gmail.googleapis.com/upload/gmail/v1/users/me/messages/send?uploadType=media',{
      method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'message/rfc822'},
      body:message,signal:AbortSignal.timeout(30000),
    });
  }catch{
    throw Error('ยังยืนยันผลการส่งไม่ได้ กรุณาตรวจโฟลเดอร์ส่งแล้วใน Gmail ก่อนลองอีกครั้ง');
  }
  if(response.ok)return;
  if(response.status===401)throw Error('สิทธิ์ Google หมดอายุ กรุณากดส่งเพื่อเลือกบัญชีใหม่');
  if(response.status===403)throw Error('บัญชีนี้ส่งไม่ได้ กรุณาตรวจว่าเปิด Gmail API และอนุญาตสิทธิ์ส่งอีเมลแล้ว');
  if(response.status===413)throw Error('ไฟล์แนบมีขนาดเกินที่ Gmail รองรับ กรุณาลดจำนวนไฟล์แล้วส่งใหม่');
  if(response.status>=500)throw Error('Gmail ยังยืนยันผลการส่งไม่ได้ กรุณาตรวจโฟลเดอร์ส่งแล้วก่อนลองอีกครั้ง');
  throw Error('Gmail ส่งอีเมลไม่สำเร็จ กรุณาตรวจผู้รับและไฟล์แนบ');
}
