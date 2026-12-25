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
  job,tokenStatus=200,failDrive=false,owner=ownerEmail,users,memberWrites=false,version=1,headerOverride,auditFail=false,lockBusy=false,analyticsEnabled=false,analyticsMode='company',analyticsStart=new Date(Date.now()-86400000).toISOString(),pilotEmails='',settings=[]}={}){
  const mockClaims={...claims,...claimOverrides};
  const rowData={USERS:(users??[user]).map(r=>[...r]),JOBS:job?[[...job]]:[],REVISIONS:[],ACTIVITY_LOG:[],EXPORT_LOG:[],SETTINGS:settings.map(r=>[...r])};
  const formats=[],writes=[];
  let maxRows=1000;
  const schema={...headers,USERS:headerOverride??(version===2?headers.USERS.concat(['employee_id','department','my_jobs','inventory','reports','updated_by']):headers.USERS)};
  const sheets={};
  for(const [name,head] of Object.entries(schema)){
    const cell=(row,col)=>row===1 ? head[col-1] : rowData[name][row-2]?.[col-1];
    sheets[name]={
      getLastColumn:()=>head.length,
      getLastRow:()=>rowData[name].length+1,
      getMaxRows:()=>maxRows,
      insertRowsAfter:(_,count)=>{maxRows+=count;},
      getRange:(row=1,col=1,n=1,width=1)=>({
        getDisplayValues:()=>Array.from({length:n},(_,i)=>Array.from({length:width},(_,j)=>String(cell(row+i,col+j)??''))),
        getValue:()=>cell(row,col)??'',
        getFormula:()=>'',
        setNumberFormat:fmt=>{formats.push({name,row,col,fmt});},
        setValues:values=>{
          writes.push({name,row,col,n:values.length,width:values[0].length});
          for(let i=0;i<values.length;i++){
            const target=rowData[name][row-2+i]??(rowData[name][row-2+i]=[]);
            for(let j=0;j<values[i].length;j++)target[col-1+j]=values[i][j];
          }
        },
        setValue:value=>{rowData[name][row-2][col-1]=value;}
      }),
      appendRow:row=>{if(name==='ACTIVITY_LOG'&&auditFail)throw Error('synthetic audit failure');rowData[name].push([...row]);writes.push({name,append:true});}
    };
  }
  const ss={getSheetByName:name=>sheets[name]??null};
  const context={
    PropertiesService:{getScriptProperties:()=>({getProperty:name=>({
      GOOGLE_WEB_CLIENT_ID:clientId, SPREADSHEET_ID:'13OH6pmt-HdAOIzgrVa3IfB8dHttPaK7tfIwwDXzsC9g',
      PROJECTS_FOLDER_ID:folderId, HUB_OWNER_EMAIL:owner,HUB_MEMBER_WRITES_ENABLED:memberWrites?'true':'false',HUB_ANALYTICS_ENABLED:analyticsEnabled?'true':'false',HUB_ANALYTICS_MODE:analyticsMode,HUB_ANALYTICS_START_AT:analyticsStart,HUB_ANALYTICS_PILOT_EMAILS:pilotEmails
    })[name]||''})},
    UrlFetchApp:{fetch:()=>({getResponseCode:()=>tokenStatus,getContentText:()=>JSON.stringify(mockClaims)})},
    SpreadsheetApp:{openById:()=>ss,flush(){}},LockService:{getScriptLock:()=>({tryLock:()=>!lockBusy,releaseLock(){}})},
    Utilities:{getUuid:()=>'12345678-1234-4abc-8123-123456789012'},
    DriveApp:{getFolderById:()=>{if(failDrive)throw Error('Not found');return {getId:()=>folderId};},
      getFileById:()=>{throw Error('No file');}},
    Date,JSON,Error,Math,Number,String,Object,Array,RegExp,Set,parseInt,encodeURIComponent
  };
  vm.createContext(context);
  vm.runInContext(source,context,{filename:'Code.gs'});
  context.testData={rowData,formats,writes};
  return context;
}
const request=(ctx,action='auth.me',payload={})=>ctx.hubRpc({action,idToken:'x'.repeat(150),payload:action==='analytics.record'?{consentVersion:1,...payload}:payload});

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

// Task 01.7 uses fabricated rows only; production is never contacted.
const person={mode:'add',email:'person@dhas.com',displayName:'Synthetic Member',role:'Designer',status:'active'};
const extended={...person,employeeId:'000123',department:'Design',myJobs:'Deny',inventory:'Allow',reports:'Default'};
function ownerV2(options={}){
  return makeContext({version:2,claimOverrides:ownerClaims,users:[ownerRow],memberWrites:true,...options});
}
test('12-field member round trip preserves leading zeroes, permissions and verified audit actor',()=>{
  const ctx=ownerV2();
  const result=request(ctx,'members.save',{...extended,updatedBy:'forged@dhas.com',updatedAt:'1999-01-01',owner:true});
  assert.equal(result.ok,true,JSON.stringify(result));
  assert.equal(result.data.employeeId,'000123');
  assert.equal(result.data.myJobs,'Deny');
  assert.equal(result.data.inventory,'Allow');
  assert.equal(result.data.updatedBy,ownerEmail);
  assert.notEqual(result.data.updatedAt,'1999-01-01');
  assert.equal(result.data.auditLogged,true);
  const list=request(ctx,'members.list');
  assert.equal(list.data.schemaVersion,'2');
  assert.equal(list.data.members[1].employeeId,'000123');
  assert.equal(list.data.members[1].department,'Design');
  assert.equal(list.data.members[1].updatedBy,ownerEmail);
  assert.equal(ctx.testData.rowData.USERS[1][6],'000123');
  assert.equal(ctx.testData.formats[0].fmt,'@');
  const log=ctx.testData.rowData.ACTIVITY_LOG[0];
  assert.equal(log[2],ownerEmail);
  assert.equal(log[4],'member.add');
  assert.equal(log[7],'success');
  assert.equal(JSON.parse(log[8]).targetEmail,person.email);
  assert.equal(log[8].includes('000123'),false);
});
test('legacy writes still work on a migrated header and do not overwrite new fields',()=>{
  const ctx=ownerV2();
  assert.equal(request(ctx,'members.save',extended).ok,true);
  const changed=request(ctx,'members.save',{...person,mode:'update',displayName:'Changed Name',status:'disabled'});
  assert.equal(changed.ok,true);
  assert.equal(changed.data.employeeId,'000123');
  assert.equal(changed.data.department,'Design');
  assert.equal(changed.data.myJobs,'Deny');
  assert.equal(changed.data.status,'disabled');
  const originalCreated=changed.data.createdAt;
  const blank=request(ctx,'members.save',{email:person.email,mode:'update',displayName:'',role:'',status:'',employeeId:'',department:'',myJobs:'',inventory:'',reports:''});
  assert.equal(blank.ok,true);
  assert.equal(blank.data.status,'disabled');
  assert.equal(blank.data.myJobs,'Deny');
  assert.equal(blank.data.inventory,'Allow');
  assert.equal(blank.data.createdAt,originalCreated);
  assert.equal(blank.data.displayName,'Changed Name');
  const reset=request(ctx,'members.save',{email:person.email,mode:'update',myJobs:'Default'});
  assert.equal(reset.ok,true);
  assert.equal(reset.data.myJobs,'Default');
  assert.equal(reset.data.status,'disabled');
  assert.equal(ctx.testData.rowData.ACTIVITY_LOG.length,4);
});
test('legacy six-column API remains compatible but refuses explicit extended writes',()=>{
  const ctx=makeContext({claimOverrides:ownerClaims,user:ownerRow,memberWrites:true});
  assert.equal(request(ctx,'members.save',extended).error.code,'BAD_SCHEMA');
  assert.equal(ctx.testData.writes.length,0);
  assert.equal(request(ctx,'members.save',person).ok,true);
  const out=request(ctx,'members.list').data;
  assert.equal(out.schemaVersion,'1');
  assert.equal(out.members[1].employeeId,'');
  assert.equal(out.members[1].myJobs,'Default');
});
test('invalid, duplicate, mismatching employee ID, role or permission never mutate a row',()=>{
  const ctx=ownerV2();
  assert.equal(request(ctx,'members.save',extended).ok,true);
  const before=ctx.testData.writes.length;
  for(const [patch,code] of [
    [{email:'other@dhas.com',employeeId:'000123'},'CONFLICT'],
    [{email:'other@dhas.com',employeeId:'=1+1'},'BAD_REQUEST'],
    [{email:'other@dhas.com',employeeId:'000999',department:'=IMPORTXML()'},'BAD_REQUEST'],
    [{email:'other@dhas.com',employeeId:'000999',role:'Employee'},'BAD_REQUEST'],
    [{email:'other@dhas.com',employeeId:'000999',myJobs:'Admin'},'BAD_REQUEST'],
    [{mode:'update',employeeId:'000999'},'CONFLICT'],
    [{email:ownerEmail,mode:'update'},'BAD_REQUEST'],
    [{email:'other@gmail.com'},'BAD_REQUEST'],
    [{email:'person@dhas.com'},'CONFLICT']
  ]){
    assert.equal(request(ctx,'members.save',{...extended,...patch}).error.code,code,JSON.stringify(patch));
  }
  assert.equal(ctx.testData.writes.length,before);
});
test('exact 12-column order is required, with zero writes on mismatch',()=>{
  const invalid=headers.USERS.concat(['department','employee_id','my_jobs','inventory','reports','updated_by']);
  const ctx=ownerV2({headerOverride:invalid});
  assert.equal(request(ctx,'members.save',extended).error.code,'BAD_SCHEMA');
  assert.equal(ctx.testData.writes.length,0);
});
test('delegated Admin cannot mutate Owner or other Admin, cannot assign Admin',()=>{
  const delegate=['delegate@dhas.com','Delegate','Admin','active','','','000000','Team','Default','Default','Default',''];
  const ctx=makeContext({version:2,claimOverrides:{email:delegate[0]},users:[ownerRow,delegate],memberWrites:true});
  assert.equal(request(ctx,'members.save',{...extended,email:ownerEmail,mode:'update'}).error.code,'BAD_REQUEST');
  assert.equal(request(ctx,'members.save',{...extended,email:delegate[0],mode:'update',role:'Sales'}).error.code,'FORBIDDEN');
  assert.equal(request(ctx,'members.save',{...extended,role:'Admin'}).error.code,'FORBIDDEN');
  assert.equal(ctx.testData.writes.length,0);
  assert.equal(request(ctx,'members.save',extended).ok,true);
  assert.equal(request(ctx,'members.list').data.members.find(x=>x.email===person.email).updatedBy,delegate[0]);
});
test('permission Deny blocks My Jobs RPC, invalid value is fail-closed, Owner remains protected',()=>{
  for(const decision of ['Deny','malformed']){
    const user=['designer@dhas.com','Designer','Designer','active','','','000222','Design',decision,'Allow','Default',''];
    const ctx=makeContext({version:2,users:[user]});
    const actor=request(ctx,'auth.me').data;
    assert.equal(actor.permissions.myJobs,'Deny');
    assert.equal(actor.effectivePermissions.myJobs,false);
    assert.equal(actor.effectivePermissions.inventory,false);
    assert.equal(actor.effectivePermissions.reports,false);
    for(const [action,payload] of [['jobs.list',{}],['jobs.get',{jobId:'ART-2026-000001'}],['revisions.list',{jobId:'ART-2026-000001'}]])
      assert.equal(request(ctx,action,payload).error.code,'FORBIDDEN');
  }
  const ownerWithDeny=[...ownerRow,'','','000333','Owner','Deny','Deny','Deny',''];
  const ctx=ownerV2({users:[ownerWithDeny]});
  assert.equal(request(ctx,'auth.me').data.effectivePermissions.myJobs,true);
  assert.equal(request(ctx,'jobs.list',{}).ok,true);
});
test('writes disabled and concurrent lock prevent member mutation',()=>{
  for(const [opts,code] of [[{memberWrites:false},'WRITES_DISABLED'],[{lockBusy:true},'BUSY']]){
    const ctx=ownerV2(opts);
    assert.equal(request(ctx,'members.save',extended).error.code,code);
    assert.equal(ctx.testData.writes.length,0);
  }
});
test('audit failure reports partial outcome without pretending member save failed',()=>{
  const ctx=ownerV2({auditFail:true});
  const r=request(ctx,'members.save',extended);
  assert.equal(r.ok,true);
  assert.equal(r.data.auditLogged,false);
  assert.match(r.data.warning,/Member saved/);
  assert.equal(request(ctx,'members.list').data.members[1].updatedBy,ownerEmail);
});

test('V8 bridge preserves both exact origins and routes responses only to the validated requester',()=>{
  const html=readFileSync(path.join(here,'../backend/apps-script/Bridge.html'),'utf8');
  const oldOrigin='https://somchais1113-ui.github.io',newOrigin='https://sccustom.vercel.app';
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1].replace('<?!= parentOriginJson ?>',JSON.stringify(oldOrigin));
  const posts=[],requests=[];
  let listener,success,failure;
  const top={postMessage:(message,origin)=>posts.push({message,origin})};
  const window={top,addEventListener:(type,callback)=>{if(type==='message')listener=callback;}};
  const run={withSuccessHandler(fn){success=fn;return this;},withFailureHandler(fn){failure=fn;return this;},hubRpc(req){requests.push(req);if(req.payload.fail)failure();else success({ok:true,data:'synthetic'});}};
  vm.runInNewContext(script,{window,google:{script:{run}}});
  assert.equal(posts.length,2);
  assert.deepEqual(posts.map(x=>x.origin),[oldOrigin,newOrigin]);
  const data={channel:'sccustom.hub.v1',type:'request',id:'abcd123456789abc',action:'auth.me',idToken:'synthetic',payload:{}};
  for(const origin of [oldOrigin,newOrigin]){
    listener({source:top,origin,data});
    assert.equal(posts.at(-1).origin,origin);
    assert.equal(posts.at(-1).message.result.ok,true);
  }
  const count=requests.length;
  listener({source:top,origin:newOrigin+'.bad.test',data});
  listener({source:{},origin:newOrigin,data});
  listener({source:top,origin:newOrigin,data:{...data,id:'bad'}});
  assert.equal(requests.length,count);
  listener({source:top,origin:newOrigin,data:{...data,payload:{fail:true}}});
  assert.equal(posts.at(-1).origin,newOrigin);
  assert.equal(posts.at(-1).message.result.ok,false);
});

test('only verified Admin and Owner receive inventory and report access, regardless of overrides',()=>{
  for(const role of ['Sales','Designer','Manager','Admin']){
    const user=['designer@dhas.com','Test',role,'active','','','000222','Design','Default','Allow','Allow',''];
    const ctx=makeContext({version:2,users:[user]});
    const actor=request(ctx,'auth.me').data;
    assert.equal(actor.effectivePermissions.inventory,role==='Admin');
    assert.equal(actor.effectivePermissions.reports,role==='Admin');
    assert.equal(actor.effectivePermissions.myJobs,true);
  }
});

const sampleEvent=(id,action,extra={})=>({id:'00000000-0000-4000-8000-'+String(id).padStart(12,'0'),action,at:new Date().toISOString(),jobKey:'99999999-1111-4111-8111-999999999999',jobId:'ART-2026-000001',revision:1,brand:'Quantum',product:'qtm-123456',method:'Silkscreen',quantity:1200,artworkReady:true,...extra});
test('analytics writes are off by default and do not alter live member/job tables',()=>{
 const ctx=makeContext();
 assert.equal(request(ctx,'analytics.record',{events:[sampleEvent(1,'job.saved')]}).error.code,'WRITES_DISABLED');
 assert.equal(ctx.testData.writes.length,0);
});
test('analytics batch is idempotent, strict, and only records verified actor',()=>{
 const ctx=makeContext({analyticsEnabled:true,version:2,user:['designer@dhas.com','Designer','Designer','active','','','','Design','','','',''],settings:[['analytics_bu_by_department','{"Design":"BU Writing"}','']]});
 const events=[sampleEvent(1,'job.saved',{actorEmail:'forged@example.com',customer:'Secret',artwork:'SECRET'}),sampleEvent(2,'job.saved')];
 assert.equal(request(ctx,'analytics.record',{events}).ok,true);
 assert.equal(request(ctx,'analytics.record',{events}).data.duplicates.length,2);
 assert.equal(ctx.testData.rowData.ACTIVITY_LOG.length,2);
 const row=ctx.testData.rowData.ACTIVITY_LOG[0];
 assert.equal(row[2],'designer@dhas.com');assert.equal(JSON.parse(row[8]).bu,'BU Writing');assert.ok(!row[8].includes('SECRET'));assert.ok(!row[8].includes('forged'));
 assert.equal(request(ctx,'analytics.record',{events:[{...events[0],quantity:999}]}).error.code,'CONFLICT');
 assert.equal(request(ctx,'analytics.record',{events:[sampleEvent(3,'job.saved',{quantity:-1})]}).error.code,'BAD_REQUEST');
 assert.equal(request(ctx,'analytics.summary',{from:'2026-01-01',to:'2026-12-31'}).error.code,'FORBIDDEN');
});
test('Admin report deduplicates jobs, revisions and exports, reports recorded quantity and permission',()=>{
 const ctx=makeContext({analyticsEnabled:true,version:2,user:['designer@dhas.com','Admin','Admin','active','','','','Design','','','','']});
 const at=new Date().toISOString(),day=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
 const events=[sampleEvent(1,'workspace.open',{at}),sampleEvent(2,'job.saved',{at}),sampleEvent(3,'job.saved',{at,revision:2,quantity:1500}),sampleEvent(4,'job.approved',{at,revision:2,quantity:1500}),sampleEvent(5,'artwork.export',{at,revision:2,quantity:1500,format:'draft-pdf',exportId:'SCX-20261225120000-ABC123'}),sampleEvent(6,'artwork.export',{at,revision:2,quantity:1500,format:'draft-pdf',exportId:'SCX-20261225120000-ABC123'}),sampleEvent(7,'work.interval',{at,revision:2,activeSeconds:120})];
 assert.equal(request(ctx,'analytics.record',{events}).ok,true);
 const report=request(ctx,'analytics.summary',{from:day,to:day});
 assert.equal(report.ok,true,JSON.stringify(report));const t=report.data.totals;
 assert.equal(t.users,1);assert.equal(t.jobs,1);assert.equal(t.artworks,1);assert.equal(t.revisions,1);assert.equal(t.approved,1);assert.equal(t.firstPass,0);assert.equal(t.exports,1);assert.equal(t.quantity,1500);assert.equal(t.activeSeconds,120);
 assert.equal(request(ctx,'analytics.summary',{from:day,to:day,bu:'Missing'}).data.totals.jobs,0);
});

test('only Admin may set BU for active member, using SETTINGS without altering USERS',()=>{
 const user=['designer@dhas.com','Admin','Admin','active','','','','Design','','','',''];
 const ctx=makeContext({analyticsEnabled:true,version:2,user});
 const saved=request(ctx,'analytics.bu.save',{email:'designer@dhas.com',bu:'BU 3'});
 assert.equal(saved.ok,true,JSON.stringify(saved));
 assert.equal(ctx.testData.rowData.SETTINGS.length,1);
 assert.equal(JSON.parse(ctx.testData.rowData.SETTINGS[0][1])['designer@dhas.com'],'BU 3');
 assert.equal(ctx.testData.rowData.USERS[0][7],'Design');
 assert.equal(request(ctx,'analytics.record',{events:[sampleEvent(1,'job.saved')]}).ok,true);
 assert.equal(JSON.parse(ctx.testData.rowData.ACTIVITY_LOG.find(r=>r[4]==='job.saved')[8]).bu,'BU 3');
 const ordinary=makeContext({analyticsEnabled:true});
 assert.equal(request(ordinary,'analytics.bu.save',{email:'designer@dhas.com',bu:'BU 3'}).error.code,'FORBIDDEN');
 assert.equal(request(ctx,'analytics.bu.save',{email:'not-listed@dhas.com',bu:'BU 3'}).error.code,'NOT_FOUND');
});
test('ten distinct verified actors can report one job each without duplicate refresh or export',()=>{
 const ctx=makeContext({analyticsEnabled:true,version:2,user:['designer@dhas.com','Admin','Admin','active','','','','Design','','','','']});
 const ss=ctx.SpreadsheetApp.openById();
 for(let i=1;i<=10;i++){
   const identity={email:'staff'+i+'@dhas.com',owner:false,sub:String(i)};
   const event=sampleEvent(i,'job.saved',{jobKey:'11111111-1111-4111-8111-'+String(i).padStart(12,'0'),quantity:50});
   assert.equal(ctx.analyticsRecord_(ss,identity,{consentVersion:1,events:[event]}).accepted.length,1);
   assert.equal(ctx.analyticsRecord_(ss,identity,{consentVersion:1,events:[event]}).duplicates.length,1);
 }
 const day=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
 const report=request(ctx,'analytics.summary',{from:day,to:day}).data;
 assert.equal(report.totals.users,10);assert.equal(report.totals.jobs,10);assert.equal(report.totals.quantity,500);
});

test('profile OAuth verification checks exact audience and verified hosted domain and never sends a token in URL',()=>{
 const ctx=makeContext({analyticsEnabled:true});
 const props=ctx.PropertiesService.getScriptProperties();
 ctx.PropertiesService.getScriptProperties=()=>({getProperty:name=>name==='PROFILE_GOOGLE_WEB_CLIENT_ID'?'123456-profile.apps.googleusercontent.com':props.getProperty(name)});
 const token='synthetic_access_token_123456',client='123456-profile.apps.googleusercontent.com';
 const reply=x=>({getResponseCode:()=>200,getContentText:()=>JSON.stringify(x)});
 ctx.UrlFetchApp.fetch=(url,opts)=>{
   assert.ok(!url.includes(token));
   if(url.includes('tokeninfo')){assert.equal(opts.method,'post');assert.equal(opts.payload.access_token,token);return reply({audience:client,issued_to:client,expires_in:120,user_id:'123',email:'test@dhas.com'});}
   assert.equal(opts.headers.Authorization,'Bearer '+token);return reply({sub:'123',email:'test@dhas.com',email_verified:true,hd:'dhas.com'});
 };
 const id=ctx.analyticsProfileIdentity_(token,{ownerEmail:ownerEmail});
 assert.equal(id.email,'test@dhas.com');
 ctx.UrlFetchApp.fetch=()=>reply({audience:'wrong-client',issued_to:client,expires_in:120});
 assert.throws(()=>ctx.analyticsProfileIdentity_(token,{ownerEmail:ownerEmail}),/verification failed/);
});

test('rollout fails closed if launch mode or start is missing or in the future',()=>{
 for(const config of [{analyticsStart:''},{analyticsMode:''},{analyticsMode:'pilot',pilotEmails:''},{analyticsStart:'2099-01-01T00:00:00Z'}]){
  const ctx=makeContext({analyticsEnabled:true,...config});
  assert.equal(request(ctx,'analytics.record',{events:[sampleEvent(1,'job.saved')]}).error.code,'WRITES_DISABLED');
  assert.equal(ctx.testData.writes.length,0);
 }
});
test('only allowlisted verified pilot identity can record, and no consent means no write',()=>{
 const blocked=makeContext({analyticsEnabled:true,analyticsMode:'pilot',pilotEmails:'different@dhas.com'});
 assert.equal(request(blocked,'analytics.check').data.enabled,false);
 assert.equal(request(blocked,'analytics.record',{events:[sampleEvent(1,'job.saved')]}).error.code,'FORBIDDEN');
 assert.equal(blocked.testData.writes.length,0);
 const allowed=makeContext({analyticsEnabled:true,analyticsMode:'pilot',pilotEmails:'designer@dhas.com'});
 assert.equal(request(allowed,'analytics.check').data.enabled,true);
 assert.equal(request(allowed,'analytics.record',{consentVersion:0,events:[sampleEvent(1,'job.saved')]}).error.code,'CONSENT_REQUIRED');
 assert.equal(allowed.testData.writes.length,0);
 assert.equal(request(allowed,'analytics.record',{events:[sampleEvent(1,'job.saved')]}).data.accepted.length,1);
});
test('rollout cutoff discards old saves and intervals that begin before launch',()=>{
 const cutoff=Date.now()-120000;
 const ctx=makeContext({analyticsEnabled:true,analyticsStart:new Date(cutoff).toISOString()});
 const events=[sampleEvent(1,'job.saved',{at:new Date(cutoff-1000).toISOString()}),sampleEvent(2,'work.interval',{at:new Date(cutoff+30000).toISOString(),activeSeconds:60}),sampleEvent(3,'job.saved')];
 const r=request(ctx,'analytics.record',{events});
 assert.equal(r.ok,true);assert.equal(r.data.expired.length,2);assert.equal(r.data.accepted.length,1);
 assert.equal(ctx.testData.rowData.ACTIVITY_LOG.length,1);
 assert.equal(request(ctx,'analytics.record',{events}).data.duplicates.length,1);
 assert.equal(ctx.testData.rowData.ACTIVITY_LOG.length,1);
});
test('read-only profile check validates provider identity but cannot read reports',()=>{
 const ctx=makeContext({analyticsEnabled:false});
 const props=ctx.PropertiesService.getScriptProperties();
 const client='123456-profile.apps.googleusercontent.com';
 ctx.PropertiesService.getScriptProperties=()=>({getProperty:name=>name==='PROFILE_GOOGLE_WEB_CLIENT_ID'?client:props.getProperty(name)});
 ctx.UrlFetchApp.fetch=(url,opts)=>({getResponseCode:()=>200,getContentText:()=>JSON.stringify(url.includes('tokeninfo')?{audience:client,issued_to:client,expires_in:120,user_id:'123',email:'designer@dhas.com'}:{sub:'123',email:'designer@dhas.com',email_verified:true,hd:'dhas.com'})});
 const token='synthetic_access_token_123456';
 const r=ctx.hubRpc({action:'analytics.check',idToken:token,payload:{credentialType:'profile'}});
 assert.equal(r.ok,true);assert.equal(r.data.verified,true);assert.equal(r.data.enabled,false);
 assert.equal(ctx.hubRpc({action:'analytics.summary',idToken:token,payload:{credentialType:'profile'}}).error.code,'UNAUTHENTICATED');
 assert.equal(ctx.testData.writes.length,0);
});

test('100-job demo uses identical aggregator but never reads or writes the real activity log',()=>{
 const ctx=makeContext({analyticsEnabled:false,user:['designer@dhas.com','Admin','Admin','active']});
 const day=new Date(Date.now()+7*3600000).toISOString().slice(0,10),y=Number(day.slice(0,4)),m=Number(day.slice(5,7));
 const from=new Date(Date.UTC(y,m-3,1)).toISOString().slice(0,10);
 // Make any live activity or BU settings read fail: the isolated demo must still work.
 const ss=ctx.SpreadsheetApp.openById(),get=ss.getSheetByName;
 ctx.SpreadsheetApp.openById=()=>({getSheetByName:n=>{if(['ACTIVITY_LOG','SETTINGS'].includes(n))throw Error('No live log access in demo');return get(n)}});
 const res=request(ctx,'analytics.demo',{from,to:day});
 assert.equal(res.ok,true,JSON.stringify(res));
 const d=res.data;
 assert.equal(d.demo,true);assert.equal(d.demoJobCount,100);assert.equal(d.totals.jobs,100);assert.equal(d.totals.users,10);
 assert.equal(d.totals.artworks,80);assert.ok(new Set(d.users.map(u=>u.jobs)).size>5);assert.equal(d.methods.Silkscreen,45);assert.equal(d.methods.Engraving,25);assert.equal(d.methods.Folder,20);assert.equal(d.methods.Sleeve,10);assert.equal(d.formats['draft-pdf'],30);assert.equal(d.formats['draft-png'],20);assert.equal(d.formats['production-svg'],10);assert.ok(d.totals.revisions>0&&d.totals.approved>0&&d.totals.exports>0&&d.totals.activeSeconds>0);
 assert.equal(d.details.length,100);assert.ok(d.details.every(x=>x.jobId.startsWith('DEMO-')&&x.user.startsWith('DEMO User')));
 assert.ok(d.registered.every(x=>x.email.endsWith('@example.invalid')));
 assert.equal(d.totals.quantity,d.details.reduce((n,x)=>n+(x.quantity||0),0));assert.equal(ctx.testData.writes.length,0);
 const month=day.slice(0,7),subset=request(ctx,'analytics.demo',{from:month+'-01',to:day}).data;
 assert.ok(subset.totals.jobs>0&&subset.totals.jobs<100);
 const bu=d.availableBUs[0],group=request(ctx,'analytics.demo',{from,to:day,bu}).data;
 assert.equal(group.totals.jobs,d.details.filter(x=>x.bu===bu).length);
 ctx.SpreadsheetApp.openById=()=>ss;
 assert.equal(request(ctx,'analytics.summary',{from,to:day}).data.totals.jobs,0);
 assert.equal(ctx.testData.rowData.ACTIVITY_LOG.length,0);
 assert.equal(request(makeContext(),'analytics.demo',{from,to:day}).error.code,'FORBIDDEN');
});
