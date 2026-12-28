// Production-shaped, isolated in-memory Google Sheets and OAuth fixture.
// Executes real Apps Script hubRpc; never contacts Google, never uses employee details.
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../backend/apps-script/Code.gs',import.meta.url),'utf8');
const headers={
 USERS:['email','display_name','role','status','created_at','updated_at','employee_id','department','my_jobs','inventory','reports','updated_by'],
 JOBS:['job_id','customer_name','product_id','product_asset_version','brand_id','status','owner_email','created_at','updated_at','updated_by','current_revision','project_file_id','folder_id','thumbnail_file_id','schema_version'],
 REVISIONS:['revision_id','job_id','revision_number','base_revision','project_file_id','created_at','created_by','checksum','schema_version','request_id'],
 ACTIVITY_LOG:['event_id','timestamp','actor_email','job_id','action','revision','request_id','result','detail'],
 EXPORT_LOG:['export_id','timestamp','actor_email','job_id','revision','format','file_id','checksum','request_id','result'],
 SETTINGS:['key','value','description']
};
const clientId='123456-test.apps.googleusercontent.com',profileClient='234567-testprofile.apps.googleusercontent.com';
const ownerEmail='qa.owner@gmail.com',ordinaryEmail='qa.staff01@dhas.com',adminEmail='qa.admin@dhas.com';
const buNames=['BU DEMO A','BU DEMO B','BU DEMO C','BU DEMO D'];
const staff=Array.from({length:10},(_,i)=>({email:'qa.staff'+String(i+1).padStart(2,'0')+'@dhas.com',name:'QA User '+String(i+1).padStart(2,'0'),bu:buNames[i<3?0:i<6?1:i<8?2:3],role:i<3?'Sales':'Designer'}));
const registration=(email,name,role,status='active',dept='')=>[email,name,role,status,'2026-10-01T00:00:00Z','','',dept,'Default','Default','Default',''];
const brands=['Quantum','Master Art','Elephant','Kioku','Elfen'];
const allProducts=['DEMO-QTM-001','DEMO-MA-002','DEMO-EL-003','DEMO-KI-004','DEMO-EF-005'];

export function buildRealisticFixture({enabled=true,includeAdmin=false}={}){
 let tick=Date.UTC(2026,9,1,2),current=ownerEmail,sequence=0,locked=false,lockBusy=false;
 const date=(v)=>new Date(v).toISOString();
 class MockDate extends Date{constructor(...a){super(...(a.length?a:[tick]));}static now(){return tick;}}
 const rowData={USERS:[registration(ownerEmail,'QA Owner','Admin'),...(includeAdmin?[registration(adminEmail,'QA Admin','Admin')]:[]),...staff.map(s=>registration(s.email,s.name,s.role,'active','DEMO Design and Sales')),registration('qa.disabled@dhas.com','QA Disabled','Designer','disabled')],JOBS:[],REVISIONS:[],ACTIVITY_LOG:[],EXPORT_LOG:[],SETTINGS:[['analytics_bu_by_email',JSON.stringify(Object.fromEntries(staff.map(s=>[s.email,s.bu]))),'Synthetic only']]};
 const sheets={};
 for(const [name,head] of Object.entries(headers)){
  let maxRows=1000;
  const val=(r,c)=>r===1?head[c-1]:rowData[name][r-2]?.[c-1];
  sheets[name]={getLastColumn:()=>head.length,getLastRow:()=>rowData[name].length+1,getMaxRows:()=>maxRows,insertRowsAfter:(_,n)=>maxRows+=n,
    getRange:(row=1,col=1,n=1,width=1)=>({getDisplayValues:()=>Array.from({length:n},(_,i)=>Array.from({length:width},(_,j)=>String(val(row+i,col+j)??''))),getValue:()=>val(row,col),getFormula:()=>'',setNumberFormat(){},setValues:values=>{for(let i=0;i<values.length;i++){let target=rowData[name][row+i-2]??(rowData[name][row+i-2]=[]);for(let j=0;j<values[i].length;j++)target[col+j-1]=values[i][j];}}}),
    appendRow:row=>rowData[name].push([...row])};
 }
 const claims=()=>({aud:clientId,iss:'https://accounts.google.com',exp:String(Math.floor(tick/1000)+3600),email_verified:'true',email:current,hd:current.endsWith('@dhas.com')?'dhas.com':undefined,sub:'synthetic-'+current});
 const response=value=>({getResponseCode:()=>200,getContentText:()=>JSON.stringify(value)});
 const ctx={Date:MockDate,PropertiesService:{getScriptProperties:()=>({getProperty:n=>({GOOGLE_WEB_CLIENT_ID:clientId,PROFILE_GOOGLE_WEB_CLIENT_ID:profileClient,HUB_OWNER_EMAIL:ownerEmail,SPREADSHEET_ID:'synthetic_spreadsheet_1234567',PROJECTS_FOLDER_ID:'synthetic_folder_123456789',HUB_ANALYTICS_ENABLED:enabled?'true':'false',HUB_ANALYTICS_MODE:'company',HUB_ANALYTICS_START_AT:'2026-10-01T00:00:00Z',HUB_MEMBER_WRITES_ENABLED:'false'})[n]||''})},
  UrlFetchApp:{fetch:(url,opts)=>{if(url.includes('/oauth2/v2/tokeninfo')){assert.equal(opts.method,'post');return response({issued_to:profileClient,audience:profileClient,expires_in:1200,email:current,user_id:'synthetic-'+current});}
    if(url.includes('userinfo'))return response({email:current,email_verified:true,hd:current.endsWith('@dhas.com')?'dhas.com':undefined,sub:'synthetic-'+current});
    return response(claims());}},
  SpreadsheetApp:{openById:()=>({getSheetByName:n=>sheets[n]??null}),flush(){}},
  LockService:{getScriptLock:()=>({tryLock:()=>{if(lockBusy||locked)return false;locked=true;return true;},releaseLock(){locked=false;}})},
  Utilities:{getUuid:()=>uuid()},DriveApp:{getFolderById:()=>({getId:()=> 'synthetic_folder_123456789'})},Date:MockDate,JSON,Math,Number,String,Object,Array,RegExp,Set,Error,encodeURIComponent};
 vm.createContext(ctx);vm.runInContext(source,ctx,{filename:'Actual-Code.gs'});
 const uuid=()=> '00000000-0000-4000-8000-'+String(++sequence).padStart(12,'0');
 const req=(email,action,payload={},profile=false)=>{current=email;return JSON.parse(JSON.stringify(ctx.hubRpc({action,idToken:profile?'synthetic_oauth_access_token_123456789':'x'.repeat(150),payload:{...(action==='analytics.record'?{consentVersion:1}:{}),...payload,...(profile?{credentialType:'profile'}:{})}})));};
 const event=(action,meta,extra={})=>({id:uuid(),action,at:date(tick),...meta,...extra});
 const send=(who,events,profile=true)=>{
   const r=req(who,'analytics.record',{events},profile);assert.equal(r.ok,true,JSON.stringify(r));return r.data;
 };
 const expected={users:enabled?10:0,jobs:0,artworks:0,revisions:0,approved:0,firstPass:0,exports:0,quantity:0,activeSeconds:0,elapsedTotal:0},oracle=[];
 if(enabled){
  // 84 jobs over three months, varied distribution, 4 BUs/5 brands, 2 methods,
  // partial approvals and reopened revisions + deliberate duplicate retries.
  for(let i=0;i<84;i++){
   const s=staff[(i*7+Math.floor(i/9))%10],brandIndex=(i*3)%brands.length;
   const start=Date.UTC(2026,9,1+i,2,0,0);
   tick=start;
   const id=i+1,ready=i%9!==0,revised=ready&&i%4===0,approved=ready&&i%5!==0;
   let qty=120+((i*137)%2880),elapsed=0,version=1,totalExports=0;
   const base={jobId:'ART-2026-'+String(id).padStart(6,'0'),jobKey:'99999999-9999-4999-8999-'+String(id).padStart(12,'0'),revision:version,brand:brands[brandIndex],product:allProducts[brandIndex],method:i%6===0?'Engraving':'Silkscreen',quantity:qty,artworkReady:ready};
   const open=event('workspace.open',{}),save=event('job.saved',base);
   const saved=send(s.email,[open,save]);assert.equal(saved.accepted.length,2);
   const retry=send(s.email,[open,save]);assert.equal(retry.duplicates.length,2);
   expected.jobs++;if(ready)expected.artworks++;
   tick=start+15*60000;const sec=180+(i*37)%600;send(s.email,[event('work.interval',base,{activeSeconds:sec})]);expected.activeSeconds+=sec;
   if(revised){
     tick=start+40*60000;send(s.email,[event('job.approved',base)]);
     tick=start+60*60000;version=2;qty+=25;Object.assign(base,{revision:version,quantity:qty});
     send(s.email,[event('job.reopened',base),event('job.saved',base)]);expected.revisions++;
   }
   if(approved){
     const advance=revised?130+(i%5)*10:45+(i%9)*10;
     tick=start+advance*60000;send(s.email,[event('job.approved',base)]);
     expected.approved++;if(!revised)expected.firstPass++;elapsed=advance*60;expected.elapsedTotal+=elapsed;
   }
   if(ready){
    tick=Math.max(tick,start+100*60000)+60000;
    const fmt=i%3===0?'draft-pdf':i%3===1?'production-svg':'draft-png';
    const exid='SCX-'+date(tick).replace(/[-:T]/g,'').slice(0,14)+'-'+String(id);
    send(s.email,[event('artwork.export',base,{format:fmt,exportId:exid})]);totalExports++;
    const duplicate=send(s.email,[event('artwork.export',base,{format:fmt,exportId:exid})]);assert.equal(duplicate.duplicates.length,1);
    if(i%3===0){tick+=60000;send(s.email,[event('artwork.export',base,{format:'production-zip',exportId:'SCX-'+date(tick).replace(/[-:T]/g,'').slice(0,14)+'-'+String(id)+'B'})]);totalExports++;}
   }
   expected.exports+=totalExports;expected.quantity+=qty;
   oracle.push({id:base.jobId,user:s.email,bu:s.bu,brand:base.brand,month:date(start).slice(0,7),qty,ready,revised,approved,exports:totalExports,active:sec,elapsed});
  }
  tick=Date.UTC(2026,11,25,2);
 }
 const report=(f={},email=ownerEmail)=>req(email,'analytics.summary',{from:'2026-10-01',to:'2026-12-25',...f});
 const summary=report();assert.equal(summary.ok,true,JSON.stringify(summary));
 for(const k of ['users','jobs','artworks','revisions','approved','firstPass','exports','quantity','activeSeconds'])assert.equal(summary.data.totals[k],expected[k],k);
 if(enabled)assert.equal(summary.data.totals.averageApprovalSeconds,Math.round(expected.elapsedTotal/expected.approved));
 assert.equal(req(ordinaryEmail,'analytics.summary',{from:'2026-10-01',to:'2026-12-25'}).error.code,'FORBIDDEN');
 assert.equal(req('qa.disabled@dhas.com','analytics.record',{events:[event('workspace.open',{})]},true).error.code,enabled?'FORBIDDEN':'WRITES_DISABLED');
 assert.equal(req('outside@example.com','analytics.record',{events:[event('workspace.open',{})]},true).error.code,'FORBIDDEN');
 assert.ok(['UNAUTHENTICATED','FORBIDDEN'].includes(req(ordinaryEmail,'analytics.bu.save',{email:ordinaryEmail,bu:'DEMO'},true).error.code));
 if(enabled){
   lockBusy=true;const blocked=req(ordinaryEmail,'analytics.record',{events:[event('workspace.open',{})]},true);assert.equal(blocked.error.code,'BUSY');lockBusy=false;
   for(const b of buNames){
     const subset=oracle.filter(j=>j.bu===b),out=report({bu:b}).data;
     assert.equal(out.totals.jobs,subset.length);assert.equal(out.totals.quantity,subset.reduce((n,j)=>n+j.qty,0));
   }
   for(const brand of brands)assert.equal(report({brand}).data.totals.jobs,oracle.filter(j=>j.brand===brand).length);
 }
 return {summary:summary.data,report,demo:(f={},email=ownerEmail)=>req(email,'analytics.demo',{from:'2026-10-01',to:'2026-12-25',...f}),auth:email=>req(email,'auth.me'),expected,oracle,rowCount:rowData.ACTIVITY_LOG.length,staff,ownerEmail,ordinaryEmail,adminEmail,buNames,dataScope:'SYNTHETIC QA ONLY'};
}
