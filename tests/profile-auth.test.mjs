import test from 'node:test';
import assert from 'node:assert/strict';
import {googleProfile,signInProfile,signOutProfile} from '../profile-auth.js';

test('optional profile uses only Google identity scopes and requires a verified account',async t=>{
  const old=globalThis.fetch;
  t.after(()=>{globalThis.fetch=old;delete globalThis.google;signOutProfile();});
  globalThis.google={accounts:{oauth2:{initTokenClient(opts){
    assert.equal(opts.scope,'openid email profile');
    assert.equal(opts.include_granted_scopes,false);
    return {requestAccessToken(args){assert.equal(args.prompt,'select_account');opts.callback({access_token:'synthetic'});}};
  }}}};
  globalThis.fetch=async(url,opts)=>{
    assert.equal(url,'https://openidconnect.googleapis.com/v1/userinfo');
    assert.equal(opts.headers.Authorization,'Bearer synthetic');
    assert.equal(opts.redirect,'error');
    return {ok:true,json:async()=>({sub:'mock',email:'tester@example.test',email_verified:false})};
  };
  const id='1234-mock.apps.googleusercontent.com';
  await assert.rejects(signInProfile(''),/OAuth Client ID/);
  await assert.rejects(signInProfile(id),/ไม่ได้ยืนยัน/);
  assert.equal(googleProfile(),null);
  globalThis.fetch=async()=>({ok:true,json:async()=>({sub:'mock',name:'Test User',email:'tester@example.test',email_verified:true,role:'Admin'})});
  const account=await signInProfile(id);
  assert.deepEqual(account,{name:'Test User',email:'tester@example.test'});
  signOutProfile();
  assert.equal(googleProfile(),null);
});
