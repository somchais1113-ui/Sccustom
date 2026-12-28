import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {buildRealisticFixture} from './executive-realistic-fixture.mjs';
const fixture=buildRealisticFixture({enabled:false,includeAdmin:true});
const root=process.env.FOLDER_QA_URL||'http://127.0.0.1:8765/';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const identityStub=`window.google={accounts:{id:{
 initialize(options){window.__qaSignIn=options},
 renderButton(container,options){const b=document.createElement('button');b.textContent='Sign in with Google';b.setAttribute('data-qa-google-button','');b.onclick=()=>{
  options.click_listener?.();const email=window.__qaEmail;
  const claims={aud:window.__qaSignIn.client_id,iss:'https://accounts.google.com',email,email_verified:true,exp:Math.floor(Date.now()/1000)+3600,sub:'qa-'+email,name:'QA User',role:'Admin'};
  const token='x.'+btoa(JSON.stringify(claims)).replace(/=+$/,'').replace(/\\+/g,'-').replace(/\\//g,'_')+'.x';
  window.__qaSignIn.callback({credential:token,state:options.state});
 };container.appendChild(b);},disableAutoSelect(){}
 }}};`;
async function scenario(email,admin,expected){
 const page=await browser.newPage({viewport:{width:1440,height:950}});
 const requests=[],forbidden=[];let releaseFirstRole;const firstRoleGate=new Promise(resolve=>{releaseFirstRole=resolve;});let roleRequests=0;
 await page.addInitScript(email=>{window.__qaEmail=email;localStorage.setItem('dhas-privacy-consent-v1',JSON.stringify({version:1,preferences:true,analytics:false}));},email);
 await page.route('https://accounts.google.com/gsi/client**',r=>r.fulfill({contentType:'application/javascript',body:identityStub}));
 await page.route(/\/hub-client\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:`export function createHubClient(){return {close(){},async request(action,token,payload){const r=await fetch('/__single-login-qa__',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,token,payload})});const result=await r.json();if(!result.ok){const e=Error(result.error.message);e.code=result.error.code;throw e;}return result.data;}};} export const validBridgeUrl=()=>true;`}));
 await page.route('**/__single-login-qa__',async r=>{
  const {action,token,payload}=r.request().postDataJSON();requests.push(action);
  const identity=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString('utf8'));
  assert.equal(identity.email,email);
  let result;
  if(action==='auth.me'){if(++roleRequests===1)await firstRoleGate;result=fixture.auth(email);}
  else if(action==='analytics.summary')result=fixture.report(payload,email);
  else{forbidden.push(action);result={ok:false,error:{code:'FORBIDDEN',message:'not authorized'}};}
  return r.fulfill({contentType:'application/json',body:JSON.stringify(result)});
 });
 await page.goto(root+'?view=landing',{waitUntil:'domcontentloaded'});
 const firstRequest=page.waitForRequest(request=>request.url().endsWith('/__single-login-qa__')&&request.postDataJSON()?.action==='auth.me');
 await page.locator('[data-qa-google-button]').click();
 // Delayed server response must start before the branded animation finishes.
 await firstRequest;
 assert.equal(await page.locator('.entry-motion-curtain').count(),1,'role verification starts during entry transition');
 await page.locator('.entry-motion-curtain').waitFor({state:'detached'});
 await page.locator('[data-design-tools]').waitFor();
 await page.locator('.rail-profile').click();
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 assert.equal(roleRequests,1,'Profile and focus should share the pending role check');
 releaseFirstRole();
 await page.waitForFunction(()=>!!document.querySelector('.rail-profile'));
 await page.locator('.rail-profile').filter({hasText:expected}).waitFor();
 assert.equal(await page.locator('nav [data-view="reports"]').count(),admin?1:0);
 assert.equal(await page.locator('nav [data-view="library"]').count(),admin?1:0);
 assert.ok(requests.includes('auth.me'));
 if(admin){
   await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
   await page.waitForTimeout(100);
   assert.equal(roleRequests,1,'Recently verified profile must not start a second role check');
   await page.locator('nav [data-view="reports"]').click();
   await page.locator('[data-action="executive-xlsx"]:enabled').waitFor();
   assert.ok(requests.includes('analytics.summary'));
   await page.reload();
   await page.locator('[data-action="executive-xlsx"]:enabled').waitFor();
   // A stale or expired credential must not retain the report route or data.
   await page.evaluate(()=>sessionStorage.removeItem('sccustom-hub-credential-v1'));
   await page.reload();
   await page.locator('[data-design-tools]').waitFor();
   assert.equal(await page.locator('nav [data-view="reports"]').count(),0);
   await page.locator('.rail-profile').click();
   await page.locator('[data-qa-google-button]').waitFor();
 }else{
   await page.goto(root+'?view=reports');await page.locator('[data-design-tools]').waitFor();
   assert.equal(await page.locator('nav [data-view="reports"]').count(),0);
   assert.ok(!requests.includes('analytics.summary'));
 }
 assert.deepEqual(forbidden,[]);
 await page.close();console.log('Single login passed:',email,admin?'Admin reports available':'reports denied');
}
try{
 await scenario(fixture.ownerEmail,true,'Owner / Admin');
 await scenario(fixture.adminEmail,true,'Admin');
 await scenario(fixture.ordinaryEmail,false,'Sales');
 await scenario('qa.disabled@dhas.com',false,'ผู้ใช้ทั่วไป');
 await scenario('outsider@example.test',false,'ผู้ใช้ทั่วไป');
 console.log('Single Google login role checks, expiry, reload and direct URL protection passed');
}finally{await browser.close();}
