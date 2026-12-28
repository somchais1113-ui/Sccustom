import test from 'node:test';
import assert from 'node:assert/strict';
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),m}};
const client='1234-hub.apps.googleusercontent.com';
const claims={aud:client,iss:'https://accounts.google.com',exp:Math.floor(Date.now()/1000)+3600,email_verified:true,email:'QA.Admin@dhas.com',sub:'synthetic',name:'ทดสอบบัญชี',role:'Admin'};
const jwt=c=>'x.'+Buffer.from(JSON.stringify(c)).toString('base64url')+'.x';
test('one Google credential creates display profile and short-lived Hub session, never persists role or token',async t=>{
 globalThis.localStorage=store();globalThis.sessionStorage=store();
 const a=await import('../profile-auth.js?single-login');
 t.after(()=>{a.signOutProfile();delete globalThis.localStorage;delete globalThis.sessionStorage});
 for(const x of [{aud:'wrong'},{exp:1},{email_verified:false},{iss:'https://wrong.example'},{sub:''}]){
  assert.throws(()=>a.acceptGoogleIdentityCredential(jwt({...claims,...x}),client));
  assert.equal(a.restoreHubCredential(),'');
 }
 const token=jwt(claims);
 assert.deepEqual(a.acceptGoogleIdentityCredential(token,client),{email:'qa.admin@dhas.com',name:'ทดสอบบัญชี'});
 assert.equal(a.restoreHubCredential(),token);
 assert.ok(!JSON.stringify([...localStorage.m.values()]).includes(token));
 assert.ok(!JSON.stringify([...localStorage.m.values()]).includes('role'));
 const reloaded=await import('../profile-auth.js?single-login-reload');
 assert.equal(reloaded.restoreHubCredential(),token);
 assert.equal(reloaded.googleProfile().email,'qa.admin@dhas.com');
 const other=jwt({...claims,sub:'other',email:'other@example.test',name:'Other'});
 a.acceptGoogleIdentityCredential(other,client);
 assert.equal(a.restoreHubCredential(),other);assert.equal(a.googleProfile().email,'other@example.test');
 a.signOutProfile();assert.equal(a.restoreHubCredential(),'');assert.equal(a.googleProfile(),null);
});
test('the backend still rejects ordinary users, disabled users, and outside accounts',async()=>{
 const {buildRealisticFixture}=await import('../scripts/executive-realistic-fixture.mjs');
 const fixture=buildRealisticFixture({enabled:false,includeAdmin:true});
 assert.equal(fixture.auth(fixture.ownerEmail).data.owner,true);
 assert.equal(fixture.auth(fixture.adminEmail).data.role,'Admin');
 assert.equal(fixture.auth(fixture.adminEmail).data.owner,false);
 assert.equal(fixture.report({},fixture.adminEmail).ok,true);
 assert.equal(fixture.report({},fixture.ordinaryEmail).error.code,'FORBIDDEN');
 assert.equal(fixture.auth('qa.disabled@dhas.com').error.code,'FORBIDDEN');
 assert.equal(fixture.auth('outside@example.test').error.code,'UNAUTHENTICATED');
});