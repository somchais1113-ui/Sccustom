import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validCompanyBridgeUrl,isGoogleBridgeOrigin} from '../company-gateway-client.js';
const pinned='https://script.google.com/a/macros/dhas.com/s/SYNTHETIC_COMPANY_GATEWAY_12345/exec';
const idToken='synthetic-id-token-only-gateway', ticket='b'.repeat(64);
const dataModule=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
test('gateway URLs stay pinned to verified Apps Script endpoint shape',()=>{
 assert.equal(validCompanyBridgeUrl(pinned),true);
 assert.equal(validCompanyBridgeUrl(pinned+'?anything=1'),false);
 assert.equal(validCompanyBridgeUrl('https://evil.example/macros/s/SYNTHETIC_COMPANY_GATEWAY_12345/exec'),false);
 assert.equal(validCompanyBridgeUrl(pinned.replace('dhas.com','other.com')),false);
 assert.equal(isGoogleBridgeOrigin('https://script.googleusercontent.com'),true);
 assert.equal(isGoogleBridgeOrigin('https://script.googleusercontent.com.evil.example'),false);
});
test('Single Login pilot uses the existing identity only at company gateway; child receives one-time ticket',async()=>{
 const prior=globalThis.window, priorGateway=globalThis.__syntheticGateway, sent=[],calls=[],opened=[];let closed=false,focuses=0;
 const peer={closed:false,focus(){focuses++;},postMessage(value,origin){sent.push({value,origin});}};
 const fake=new EventTarget();fake.location={search:'?barcodeSso=pilot'};fake.open=(url,name)=>{opened.push({url,name});return peer;};globalThis.window=fake;
 globalThis.__syntheticGateway={request:async(action,payload)=>{calls.push({action,payload});return {ticket,expiresAt:Date.now()+90000,sessionExpiresAt:Date.now()+1800000,canManage:true,role:'Owner'}},close(){closed=true}};
 try{
  let source=await readFile(new URL('../barcode-workspace.js',import.meta.url),'utf8');
  source=source.replace("'./company-gateway-client.js'",JSON.stringify(dataModule("export const createCompanyGateway=()=>globalThis.__syntheticGateway;"))).replace("'./company-sso-config.js'",JSON.stringify(dataModule("export const COMPANY_SSO_PILOT_URL="+JSON.stringify(pinned)+";export const COMPANY_SSO_OWNER_HASH='';")));
  const m=await import(dataModule(source));assert.equal(m.companySsoEnabled(),true);assert.equal(m.beginCompanySso(()=>idToken),true);
  await new Promise(r=>setImmediate(r));
  assert.equal(calls.length,1);assert.equal(calls[0].payload.idToken,idToken);assert.equal(m.barcodezyCanManage(),true);
  assert.equal(opened.length,0,'login or reload must not open Barcodezy');assert.equal(focuses,0);assert.equal(m.openCompanyBarcode('warm'),false);assert.equal(opened.length,0);
  assert.equal(m.beginCompanySso(()=>idToken),true);assert.equal(opened.length,0,'repeat login initialization must stay silent');assert.equal(calls.length,1);
  assert.equal(m.openCompanyBarcode('barcode'),true);assert.equal(opened.length,1);assert.match(opened[0].url,/hub=sccustom&auth=sso&open=barcode/);assert.doesNotMatch(opened[0].url,/ticket|synthetic-id-token/);
  const hello=sent.find(x=>x.value.action==='hello').value;
  function receive(origin,source,data){const e=new Event('message');Object.defineProperties(e,{origin:{value:origin},source:{value:source},data:{value:data}});fake.dispatchEvent(e);}
  receive('https://evil.example',peer,{type:'SCB_HUB_STATUS',nonce:hello.nonce,ready:false});assert.equal(sent.filter(x=>x.value.action==='sso.ticket').length,0);
  receive('https://barcodezyofficial.vercel.app',peer,{type:'SCB_HUB_STATUS',nonce:hello.nonce,ready:false});
  let handoff=sent.filter(x=>x.value.action==='sso.ticket');assert.equal(handoff.length,1);assert.equal(handoff[0].value.ticket,ticket);assert.doesNotMatch(JSON.stringify(sent),/synthetic-id-token-only-gateway/);
  receive('https://barcodezyofficial.vercel.app',peer,{type:'SCB_HUB_STATUS',nonce:hello.nonce,ready:true});
  assert.equal(m.barcodezyReady(),true);assert.equal(m.barcodezySsoState(),'ready');
  const focusBefore=focuses;assert.equal(m.beginCompanySso(()=>idToken),true);assert.equal(focuses,focusBefore,'preload must not focus an existing tab');assert.equal(opened.length,1);
  m.openCompanyBarcode('barcode','batch');assert.equal(opened.length,1);assert.equal(sent.at(-1).value.action,'barcode');
  m.disconnectBarcodezy();assert.equal(sent.at(-1).value.action,'signout');assert.equal(closed,true);assert.equal(m.barcodezyCanManage(),false);
 }finally{globalThis.window=prior;globalThis.__syntheticGateway=priorGateway;}
});

test('official production owner routing never accepts guest, another employee or preview query override',async()=>{
 const prior=globalThis.window;const fake=new EventTarget();fake.location={origin:'https://sccustom.vercel.app',search:'?barcodeSso=pilot'};globalThis.window=fake;
 const {createHash}=await import('node:crypto');const email='synthetic-owner@dhas.com';const hash=createHash('sha256').update(email).digest('hex');
 try{
  let source=await readFile(new URL('../barcode-workspace.js',import.meta.url),'utf8');
  source=source.replace("'./company-gateway-client.js'",JSON.stringify(dataModule("export const createCompanyGateway=()=>{throw Error('not needed')};"))).replace("'./company-sso-config.js'",JSON.stringify(dataModule("export const COMPANY_SSO_PILOT_URL="+JSON.stringify(pinned)+";export const COMPANY_SSO_OWNER_HASH="+JSON.stringify(hash)+";")));
  const m=await import(dataModule(source));assert.equal(m.companySsoEnabled(),false);assert.equal(m.companySsoEnabled(email),false);assert.equal(await m.prepareCompanySsoIdentity('another@dhas.com'),false);assert.equal(await m.prepareCompanySsoIdentity(email),true);assert.equal(m.companySsoEnabled(email),true);assert.equal(m.companySsoEnabled('another@dhas.com'),false);assert.equal(m.companySsoEnabled('owner@gmail.com'),false);assert.equal(m.companySsoEnabled(),false);
 }finally{globalThis.window=prior;}
});
