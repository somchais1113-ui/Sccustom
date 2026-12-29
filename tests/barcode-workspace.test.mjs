import test from 'node:test';
import assert from 'node:assert/strict';
import {designToolsPage} from '../design-tools.js';
test('public guest explicitly opens guest without exposing company data; company status shown at entry',()=>{
 const guest=designToolsPage('th',()=>'<i/>');assert.match(guest,/barcode\.html\?workspace=guest/);assert.doesNotMatch(guest,/Barcodezy · Company Workspace/);
 const company=designToolsPage('th',()=>'<i/>','Google',{companyBarcode:true,barcodeReady:false});assert.match(company,/Barcodezy · Company Workspace/);assert.match(company,/data-action="barcode-master"/);
});
test('workspace uses exact origin, nonce, ready boolean and reuses named tab',async()=>{
 const sent=[],opened=[];const peer={closed:false,focus(){},postMessage(value,origin){sent.push({value,origin});}};
 const prior=globalThis.window, w=new EventTarget();w.open=(url,name)=>{opened.push({url,name});return peer;};globalThis.window=w;
 try{
  const m=await import('../barcode-workspace.js?test');
  function receive(origin,source,data){const event=new Event('message');Object.defineProperties(event,{origin:{value:origin},source:{value:source},data:{value:data}});w.dispatchEvent(event);}
  assert.equal(m.guestBarcodeUrl('batch'),'https://barcodezyofficial.vercel.app/barcode.html?workspace=guest&mode=batch');
  assert.equal(m.openCompanyBarcode('master'),true);assert.equal(opened.length,1);assert.match(opened[0].url,/hub=sccustom/);assert.equal(opened[0].name,'SCBarcodezyCompanyWorkspace');
  const hello=sent.at(-1).value;assert.equal(hello.action,'hello');assert.match(hello.nonce,/^[a-f0-9]{32}$/);
  const status={type:'SCB_HUB_STATUS',ready:true,nonce:hello.nonce};
  receive('https://untrusted.example',peer,status);receive('https://barcodezyofficial.vercel.app',{},status);receive('https://barcodezyofficial.vercel.app',peer,{...status,nonce:'x'});assert.equal(m.barcodezyReady(),false);
  receive('https://barcodezyofficial.vercel.app',peer,status);assert.equal(m.barcodezyReady(),true);assert.equal(sent.at(-1).value.action,'master');
  m.openCompanyBarcode('barcode','batch');assert.equal(opened.length,1);assert.deepEqual(sent.at(-1),{origin:'https://barcodezyofficial.vercel.app',value:{type:'SCB_HUB_COMMAND',action:'barcode',mode:'batch',nonce:hello.nonce}});
  m.disconnectBarcodezy();assert.equal(sent.at(-1).value.action,'signout');assert.equal(m.barcodezyReady(),false);
 }finally{globalThis.window=prior;}
});
