import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import vm from 'node:vm';
import {validBridgeUrl,trustedBridgeOrigin,HUB_READ_ACTIONS} from '../hub-client.js';

const here=path.dirname(fileURLToPath(import.meta.url));
const source=readFileSync(path.join(here,'../backend/apps-script/Code.gs'),'utf8');
const clientId='12345-sccustom.apps.googleusercontent.com';
const ownerEmail='pilot.owner@gmail.com';
const folderId='1bp_m9McEoVVm3SysRLpvx9xpO-LUId64';
const claims={
  aud:clientId,iss:'https://accounts.google.com',exp:String(Math.floor(Date.now()/1000)+3600),
  email_verified:'true',email:'designer@dhas.com',hd:'dhas.com',sub:'123'
};
const headers={
  USERS:['email','display_name','role','status','created_at','updated_at'],
  JOBS:['job_id','customer_name','product_id','product_asset_version','brand_id','status',
    'owner_email','created_at','updated_at','updated_by','current_revision','project_file_id',
    'folder_id','thumbnail_file_id','schema_version'],
  REVISIONS:['revision_id','job_id','revision_number','base_revision','project_file_id',
    'created_at','created_by','checksum','schema_version','request_id'],
  ACTIVITY_LOG:['event_id','timestamp','actor_email','job_id','action','revision','request_id','result','detail'],
  EXPORT_LOG:['export_id','timestamp','actor_email','job_id','revision','format','file_id','checksum','request_id','result'],
  SETTINGS:['key','value','description']
};
function makeContext({claimOverrides={},user=['designer@dhas.com','Designer','Designer','active'],
  job,tokenStatus=200,failDrive=false,owner=ownerEmail,users,memberWrites=false}={}){
  const mockClaims={...claims,...claimOverrides};
  const rowData={USERS:users??[user],JOBS:job?[job]:[],REVISIONS:[],ACTIVITY_LOG:[],EXPORT_LOG:[],SETTINGS:[]};
  const sheets={};
  for(const [name,head] of Object.entries(headers)){
    sheets[name]={
      getLastColumn:()=>head.length,
      getLastRow:()=>rowData[name].length+1,
      getRange:(row=1,col=1,n=1,width=1)=>({getDisplayValues:()=>[head,...rowData[name]].map(r=>Array.from({length:head.length},(_,i)=>r[i]??'')),setValues:values=>{for(let i=0;i<values.length;i++)for(let j=0;j<values[i].length;j++)rowData[name][row-2+i][col-1+j]=values[i][j];},setValue:value=>{rowData[name][row-2][col-1]=value;}}),
      appendRow:row=>rowData[name].push(row)
    };
  }
  const ss={getSheetByName:name=>sheets[name]??null};
  const context={
    PropertiesService:{getScriptProperties:()=>({getProperty:name=>({
      GOOGLE_WEB_CLIENT_ID:clientId, SPREADSHEET_ID:'13OH6pmt-HdAOIzgrVa3IfB8dHttPaK7tfIwwDXzsC9g',
      PROJECTS_FOLDER_ID:folderId, HUB_OWNER_EMAIL:owner,HUB_MEMBER_WRITES_ENABLED:memberWrites?'true':'false'
    })[name]||''})},
    UrlFetchApp:{fetch:()=>({getResponseCode:()=>tokenStatus,getContentText:()=>JSON.stringify(mockClaims)})},
    SpreadsheetApp:{openById:()=>ss,flush(){}},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
    DriveApp:{getFolderById:()=>{if(failDrive)throw Error('Not found');return {getId:()=>folderId};},
      getFileById:()=>{throw Error('No file');}},
    Date,JSON,Error,Math,Number,String,Object,Array,RegExp,parseInt,encodeURIComponent
  };
  vm.createContext(context);
  vm.runInContext(source,context,{filename:'Code.gs'});
  return context;
}
const request=(ctx,action='auth.me',payload={})=>ctx.hubRpc({action,idToken:'x'.repeat(150),payload});

test('approved user is resolved from USERS, never from client-supplied role',()=>{
  const ctx=makeContext();
  const r=ctx.hubRpc({action:'auth.me',idToken:'x'.repeat(150),
    role:'Admin',email:'admin@dhas.com',payload:{}});
  assert.equal(r.ok,true);
  assert.equal(r.data.role,'Designer');
  assert.equal(r.data.email,'designer@dhas.com');
});
test('wrong audience is blocked',()=>{
  const r=request(makeContext({claimOverrides:{aud:'other.apps.googleusercontent.com'}}));
  assert.equal(r.ok,false);assert.equal(r.error.code,'UNAUTHENTICATED');
});
test('wrong organization even with matching-looking email is blocked',()=>{
  for(const patch of [{hd:'gmail.com'},{email:'other@gmail.com'},
    {email_verified:'false'},{exp:'1'},{iss:'https://attacker.example'}]){
    const r=request(makeContext({claimOverrides:patch}));
    assert.equal(r.ok,false);assert.equal(r.error.code,'UNAUTHENTICATED');
  }
});
test('unlisted and inactive user are both denied',()=>{
  for(const user of [['other@dhas.com','','Designer','active'],
    ['designer@dhas.com','','Admin','disabled']]){
    const r=request(makeContext({user}));
    assert.equal(r.ok,false);assert.equal(r.error.code,'FORBIDDEN');
  }
});
test('invalid or expired token denied before Sheets reads',()=>{
  const ctx=makeContext({tokenStatus:400});
  const r=request(ctx);
  assert.equal(r.ok,false);assert.equal(r.error.code,'UNAUTHENTICATED');
  assert.equal(ctx.hubRpc({action:'auth.me',idToken:'bad'}).error.code,'UNAUTHENTICATED');
});
test('API is read-only; client cannot call save, restore, or log writes',()=>{
  const ctx=makeContext();
  for(const action of ['jobs.save','revisions.restore','logs.append','users.update']){
    const r=request(ctx,action);
    assert.equal(r.ok,false);assert.equal(r.error.code,'NOT_IMPLEMENTED');
  }
  assert.equal(HUB_READ_ACTIONS.includes('jobs.save'),false);
});
test('health requires auth and returns read-only status',()=>{
  const ctx=makeContext();
  const r=request(ctx,'system.health');
  assert.equal(r.ok,true);
  assert.equal(r.data.database,'ok');
  assert.equal(r.data.writeEnabled,false);
  assert.equal(request(makeContext({failDrive:true}),'system.health').error.code,'DRIVE_UNAVAILABLE');
});
test('jobs.list uses bounded pagination and only required job fields',()=>{
  const job=['ART-2026-000001','Test Customer','Q341224','1','Quantum','Draft',
    'designer@dhas.com','2026-12-10','2026-12-11','designer@dhas.com','1','','','','1'];
  const ctx=makeContext({job});
  const r=request(ctx,'jobs.list',{query:'Quantum',limit:25,offset:0});
  assert.equal(r.ok,true);assert.equal(r.data.total,1);
  assert.equal(r.data.jobs[0].job_id,'ART-2026-000001');
  assert.equal(request(ctx,'jobs.list',{limit:500}).error.code,'BAD_REQUEST');
  assert.equal(request(ctx,'jobs.list',{query:'\n'}).error.code,'BAD_REQUEST');
});
test('jobs.get rejects missing project JSON; never trusts client-provided file id',()=>{
  const job=['ART-2026-000001','Test Customer','Q341224','1','Quantum','Draft',
    'designer@dhas.com','2026-12-10','2026-12-11','designer@dhas.com','1','','','','1'];
  const ctx=makeContext({job});
  const r=request(ctx,'jobs.get',{jobId:'ART-2026-000001',fileId:'fileInjected'});
  assert.equal(r.ok,false);assert.equal(r.error.code,'NOT_READY');
  assert.equal(request(ctx,'jobs.get',{jobId:'../../other'}).error.code,'BAD_REQUEST');
});
test('bridge rejects wrong protocol, non-Google host and unsafe URLs',()=>{
  assert.equal(validBridgeUrl('https://script.google.com/macros/s/ABC-123/exec'),true);
  assert.equal(validBridgeUrl('https://evil.com/macros/s/ABC-123/exec'),false);
  assert.equal(validBridgeUrl('https://script.google.com/macros/s/ABC/exec?token=1'),false);
  assert.equal(trustedBridgeOrigin('https://script.google.com'),true);
  assert.equal(trustedBridgeOrigin('https://abc-script.googleusercontent.com'),true);
  assert.equal(trustedBridgeOrigin('https://evilscript.googleusercontent.com'),false);
  assert.equal(trustedBridgeOrigin('http://script.google.com'),false);
});

const ownerClaims={email:ownerEmail,hd:undefined};
const ownerRow=[ownerEmail,'Pilot Owner','Admin','active'];
test('only the verified configured Gmail with an active Admin record is allowed',()=>{
  const result=request(makeContext({claimOverrides:ownerClaims,user:ownerRow}));
  assert.equal(result.ok,true);
  assert.equal(result.data.role,'Admin');
  assert.equal(result.data.email,ownerEmail);
  for(const user of [[...ownerRow.slice(0,3),'disabled'],[ownerEmail,'Pilot Owner','Sales','active'],['another@gmail.com','','Admin','active']]){
    assert.equal(request(makeContext({claimOverrides:ownerClaims,user})).error.code,'FORBIDDEN');
  }
  assert.equal(request(makeContext({claimOverrides:ownerClaims,users:[ownerRow,ownerRow]})).error.code,'FORBIDDEN');
});
test('Gmail exception is exact and preserves verified-token requirements',()=>{
  for(const patch of [
    {email:'another@gmail.com'},{email:'pilotowner@gmail.com'},{email:'pilot.owner+alias@gmail.com'},{hd:'dhas.com'},
    {aud:'wrong'},{iss:'https://not-google.example'},{exp:undefined},{exp:'invalid'},{exp:'1'},
    {email_verified:false},{sub:undefined}
  ]){
    const email=patch.email??ownerEmail;
    assert.equal(request(makeContext({claimOverrides:{...ownerClaims,...patch},user:[email,'','Admin','active']})).error.code,'UNAUTHENTICATED');
  }
});
test('missing owner property fails closed and company Admin requires an active registered account',()=>{
  assert.equal(request(makeContext({owner:''})).error.code,'NOT_CONFIGURED');
  assert.equal(request(makeContext({user:['designer@dhas.com','','Admin','active']})).data.role,'Admin');
});

test('member administration rejects non-admins and supports verified company admins',()=>{
  const ctx=makeContext({memberWrites:true});
  assert.equal(request(ctx,'members.list').error.code,'FORBIDDEN');
  assert.equal(request(ctx,'members.save',{role:'Admin'}).error.code,'FORBIDDEN');
  const denied=makeContext({claimOverrides:{email:'designer@dhas.com'},user:['designer@dhas.com','D','Admin','active'],memberWrites:true});
  assert.equal(request(denied,'members.list').ok,true);
});
test('owner can list but cannot mutate unless member writes explicitly enabled',()=>{
  const ctx=makeContext({claimOverrides:ownerClaims,user:ownerRow});
  assert.equal(request(ctx,'members.list').data.writeEnabled,false);
  assert.equal(request(ctx,'members.save',{}).error.code,'WRITES_DISABLED');
});
test('owner adds, changes roles and disables a member without deleting history',()=>{
  const ctx=makeContext({claimOverrides:ownerClaims,user:ownerRow,memberWrites:true});
  const member={mode:'add',email:'new@dhas.com',displayName:'New Member',role:'Sales',status:'active'};
  assert.equal(request(ctx,'members.save',member).ok,true);
  assert.equal(request(ctx,'members.save',member).error.code,'CONFLICT');
  assert.equal(request(ctx,'members.save',{...member,mode:'update',role:'Designer',status:'disabled'}).ok,true);
  const rows=request(ctx,'members.list').data.members;
  assert.equal(rows.length,2);assert.equal(rows[0].protected,true);
  assert.equal(rows[1].role,'Designer');assert.equal(rows[1].status,'disabled');
});
test('member writes prevent owner lockout, privilege elevation, non-company accounts and spreadsheet injection',()=>{
  const ctx=makeContext({claimOverrides:ownerClaims,user:ownerRow,memberWrites:true});
  const member={mode:'add',email:'new@dhas.com',displayName:'New Member',role:'Sales',status:'active'};
  for(const patch of [{email:ownerEmail,mode:'update'},{email:'new@gmail.com'},{email:'new@dhasXcom'},{displayName:'=IMPORTXML("x","y")'},{status:'unknown'}])
    assert.equal(request(ctx,'members.save',{...member,...patch}).error.code,'BAD_REQUEST');
  assert.equal(request(ctx,'members.list').data.members.length,1);
});


test('nested Apps Script sandbox only accepts messages from the verified descendant and origin',async()=>{
  const {createHubClient,HUB_CHANNEL}=await import('../hub-client.js');
  let listener, sent;
  const top={};top.parent=top;
  const outer={parent:top};const sandbox={parent:outer};
  const inner={parent:sandbox,postMessage(message,origin){sent={message,origin}}};
  const rogue={parent:top};
  const frame={contentWindow:outer,setAttribute(){},remove(){}};
  const win={crypto:{randomUUID:()=> '12345678-1234-1234-1234-123456789012'},addEventListener(_,fn){listener=fn},removeEventListener(){}};
  const doc={createElement:()=>frame,body:{append(){}}};
  const connection=createHubClient({bridgeUrl:'https://script.google.com/macros/s/test/exec',windowRef:win,documentRef:doc,timeoutMs:1000});
  const origin='https://abc-script.googleusercontent.com';
  const event=(source,data)=>listener({source,origin,data:{channel:HUB_CHANNEL,...data}});
  event(rogue,{type:'ready'});
  event(inner,{type:'ready'});
  await connection.whenReady();
  const request=connection.request('auth.me','test-credential');
  await Promise.resolve();
  assert.equal(sent.origin,origin);
  assert.equal(sent.message.action,'auth.me');
  event(rogue,{type:'response',id:sent.message.id,result:{ok:true,data:'forged'}});
  event(inner,{type:'response',id:sent.message.id,result:{ok:true,data:'verified'}});
  assert.equal(await request,'verified');
  connection.close();
});


test('only Owner can appoint and modify Admin; delegated Admin manages other roles without lockout',()=>{
  const adminRow=['delegate@dhas.com','Delegate','Admin','active'];
  const owner=makeContext({claimOverrides:ownerClaims,user:ownerRow,memberWrites:true});
  const member={mode:'add',email:'delegate@dhas.com',displayName:'Delegate',role:'Admin',status:'active'};
  assert.equal(request(owner,'members.save',member).ok,true);
  assert.equal(request(owner,'members.list').data.members[1].role,'Admin');
  const admin=makeContext({claimOverrides:{email:adminRow[0]},users:[ownerRow,adminRow],memberWrites:true});
  assert.equal(request(admin,'auth.me').data.owner,false);
  assert.equal(request(admin,'members.list').data.members[0].protected,true);
  assert.equal(request(admin,'members.list').data.members[1].protected,true);
  assert.equal(request(admin,'members.save',{...member,mode:'update',role:'Sales'}).error.code,'FORBIDDEN');
  assert.equal(request(admin,'members.save',{...member,email:'other@dhas.com'}).error.code,'FORBIDDEN');
  assert.equal(request(admin,'members.save',{...member,email:'other@dhas.com',role:'Sales'}).ok,true);
  assert.equal(request(owner,'members.save',{...member,mode:'update',role:'Designer'}).ok,true);
});
