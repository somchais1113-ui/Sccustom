import test from 'node:test';
import assert from 'node:assert/strict';
import {artworkEmailMessage,authorizeArtworkEmail,sendArtworkEmail} from '../artwork-email.js';

test('email includes the selected files and the Thai recipient in MIME form',async()=>{
  const body='เรียน คุณสมชาย\nกรุณาตรวจแบบ';
  const files=[
    {name:'artwork.pdf',blob:new Blob(['%PDF'],{type:'application/pdf'})},
    {name:'artwork.png',blob:new Blob([Uint8Array.of(137,80,78,71)],{type:'image/png'})},
    {name:'artwork.svg',blob:new Blob(['<svg/>'],{type:'image/svg+xml'})},
  ];
  const message=await artworkEmailMessage({to:'recipient@example.com',subject:'SCCUSTOM Artwork - ART-1',body,files});
  assert.match(message,/^To: recipient@example\.com\r\nSubject: SCCUSTOM Artwork - ART-1\r\n/);
  const boundary=message.match(/boundary="([^"]+)"/)[1];
  const parts=message.split('--'+boundary);
  const contents=part=>Buffer.from(part.trim().split('\r\n\r\n').at(-1),'base64');
  assert.equal(contents(parts[1]).toString(),body);
  for(const [index,file] of files.entries()){
    const part=parts[index+2];
    assert.ok(part.includes('filename="'+file.name+'"'));
    assert.ok(part.includes('Content-Type: '+file.blob.type));
    assert.deepEqual(contents(part),Buffer.from(await file.blob.arrayBuffer()));
  }
  await assert.rejects(artworkEmailMessage({to:'recipient@example.com\r\nBcc: other@example.com',subject:'Artwork',body,files}));
  const draft=await artworkEmailMessage({to:'recipient@example.com',subject:'Artwork',body,files,draft:true});
  assert.match(draft,/\r\nX-Unsent: 1\r\n/);
  assert.match(draft,/filename="artwork\.png"/);
  assert.doesNotMatch(message,/X-Unsent/);
});

test('Google sign-in distinguishes access denied from blocked and closed popups',async t=>{
  const google=globalThis.google;
  t.after(()=>{globalThis.google=google;});
  let respond;
  globalThis.google={accounts:{oauth2:{
    initTokenClient(options){return {requestAccessToken(){respond(options);}};},
  }}};
  respond=options=>options.callback({error:'access_denied'});
  await assert.rejects(authorizeArtworkEmail('client'),/Test users/);
  respond=options=>options.error_callback({type:'popup_failed_to_open'});
  await assert.rejects(authorizeArtworkEmail('client'),/อนุญาตป๊อปอัป/);
  respond=options=>options.error_callback({type:'popup_closed'});
  await assert.rejects(authorizeArtworkEmail('client'),/Access blocked/);
});

test('Gmail handoff requests send-only permission, uploads once and reports uncertain delivery',async t=>{
  let oauthOptions,tokenOptions,request;
  const originalGoogle=globalThis.google;
  t.after(()=>{globalThis.google=originalGoogle;});
  globalThis.google={accounts:{oauth2:{
    initTokenClient(options){
      oauthOptions=options;
      return {requestAccessToken(options){
        tokenOptions=options;
        oauthOptions.callback({access_token:'test-token'});
      }};
    },
    hasGrantedAllScopes(result,scope){return result.access_token==='test-token'&&scope===oauthOptions.scope;},
  }}};
  const token=await authorizeArtworkEmail('test-client','sender@example.com');
  assert.equal(oauthOptions.scope,'https://www.googleapis.com/auth/gmail.send');
  assert.equal(oauthOptions.include_granted_scopes,false);
  assert.equal(tokenOptions.prompt,'select_account');

  const fetched=t.mock.method(globalThis,'fetch',async (url,options)=>{
    request={url,options};
    return new Response('{}',{status:200});
  });
  await sendArtworkEmail(token,'test-message');
  assert.equal(fetched.mock.callCount(),1);
  assert.match(request.url,/\/users\/me\/messages\/send\?uploadType=media$/);
  assert.equal(request.options.headers.Authorization,'Bearer test-token');
  assert.equal(request.options.headers['Content-Type'],'message/rfc822');
  assert.equal(request.options.body,'test-message');
  fetched.mock.mockImplementation(async()=>{throw Error('network');});
  await assert.rejects(sendArtworkEmail(token,'test-message'),/ยังยืนยันผลการส่งไม่ได้/);
  assert.equal(fetched.mock.callCount(),2);
});
