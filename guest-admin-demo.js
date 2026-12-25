// Browser-only synthetic Admin-Demo. No imports, endpoints, credentials or company data.
// Deterministic 100-job generator and aggregator mirror the server's isolated Demo.
// Parity is tested against the server implementation; this module never calls that server.
function analyticsDemoSource_(now){
  var today=new Date(now+7*3600000).toISOString().slice(0,10),y=Number(today.slice(0,4)),m=Number(today.slice(5,7));
  var start=Date.UTC(y,m-3,1),end=Date.parse(today+'T00:00:00Z'),span=Math.max(1,Math.floor((end-start)/86400000));
  var bus=['DEMO BU • Writing','DEMO BU • Art','DEMO BU • Office','DEMO BU • Export'];
  var brands=['DEMO Quantum','DEMO Master Art','DEMO Elephant','DEMO Kioku','DEMO Elfen'];
  var users=Array.from({length:10},function(_,i){var n=String(i+1).padStart(2,'0');return {email:'demo-'+n+'@example.invalid',name:'DEMO User '+n,department:'DEMO Team '+(i%3+1),bu:bus[i%4]};});
  var rows=[],seq=0,exportIndex=0;
  // Weighted deterministic distribution makes comparisons meaningful, while keeping
  // all 100 jobs synthetic and reproducible. No real employee, customer or SKU data.
  function weightedIndex(weights,index){
    var sum=0;for(var k=0;k<weights.length;k++){sum+=weights[k];if(index<sum)return k;}return weights.length-1;
  }
  var userWeights=[17,14,12,11,10,9,9,7,6,5],methodWeights=[45,25,20,10],skuWeights=[18,14,12,10,9,8,7,6,5,4,4,3];
  function record(user,action,t,jobId,revision,detail){
    var at=new Date(t-7*3600000).toISOString();
    rows.push({id:'DEMO-E-'+String(++seq).padStart(4,'0'),at:at,email:user.email,jobId:jobId||'',action:action,revision:revision||0,
      detail:Object.assign({schema:'sccustom.analytics.v1',observedAt:at,department:user.department,bu:user.bu,displayName:user.name},detail||{})});
  }
  for(var i=0;i<100;i++){
    var u=users[weightedIndex(userWeights,(i*37)%100)],day=start+Math.floor(i*span/99)*86400000,baseTime=day+(9*60+(i%5)*30)*60000;
    var id='DEMO-'+String(i+1).padStart(4,'0'),ready=i%5!==0,rev=1,methodIndex=weightedIndex(methodWeights,(i*31+13)%100),method=['Silkscreen','Engraving','Folder','Sleeve'][methodIndex],skuIndex=weightedIndex(skuWeights,(i*43+7)%100),qty=(methodIndex<2?100+(i*37%1700):null),details={jobKey:id,brand:brands[skuIndex%brands.length],product:'DEMO SKU '+String(101+skuIndex),method:method,quantity:qty,artworkReady:ready};
    if(!rows.some(function(row){return row.email===u.email&&row.action==='workspace.open';}))record(u,'workspace.open',baseTime-60000,'',0,{});
    record(u,'job.saved',baseTime,id,rev,details);
    var seconds=30+(i*17%420);
    record(u,'work.interval',baseTime+15*60000,id,rev,Object.assign({},details,{activeSeconds:seconds,bucket:Math.floor((baseTime+15*60000-7*3600000)/900000)}));
    if(ready&&i%4===0){
      record(u,'job.approved',baseTime+25*60000,id,rev,details);
      rev=2;if(qty!==null)qty+=25;details=Object.assign({},details,{quantity:qty});
      record(u,'job.reopened',baseTime+40*60000,id,rev,details);
      record(u,'job.saved',baseTime+55*60000,id,rev,details);
    }
    var approvalDelay=(rev>1?75:35)+(i*13)%66;
    if(ready&&i%3!==0)record(u,'job.approved',baseTime+approvalDelay*60000,id,rev,details);
    if(ready&&i%4!==1){var outputIndex=(exportIndex++*17)%60,format=outputIndex<30?'draft-pdf':outputIndex<50?'draft-png':'production-svg';record(u,'artwork.export',baseTime+Math.max(120,approvalDelay+10)*60000,id,rev,Object.assign({},details,{format:format,exportId:'DEMO-EXPORT-'+id}));}
  }
  return {rows:rows.sort(function(a,b){return a.at.localeCompare(b.at);}),registered:users};
}

function summarizeGuestDemo(payload,demoSource){
  var since=String(payload.from||''),until=String(payload.to||'');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(since)||!/^\d{4}-\d{2}-\d{2}$/.test(until)||!Number.isFinite(Date.parse(since))||!Number.isFinite(Date.parse(until))||since>until||Date.parse(until)-Date.parse(since)>366*86400000)
    throw Error('Select a report period up to one year');
  var filter=String(payload.bu||'').trim().slice(0,100),brandFilter=String(payload.brand||'').trim().slice(0,80),userFilter=String(payload.user||'').trim().slice(0,254),all=demoSource.rows,start=Date.parse(since+'T00:00:00+07:00'),end=Date.parse(until+'T23:59:59.999+07:00');
  var distinct={},jobs={},users=Object.create(null),bus=Object.create(null),months=Object.create(null),active=0,downloads=0,approvals={},ready={},rev={},first={},jobDetails=[],exportFormats=Object.create(null),methods=Object.create(null),products=Object.create(null),revisionCauses=Object.create(null),firstSaveByJob={},activeBuckets={};
  all.forEach(function(r){if(r.action==='job.saved'&&!firstSaveByJob[r.detail.jobKey])firstSaveByJob[r.detail.jobKey]=r;});
  function group(target,key){return target[key]||(target[key]={key:key,jobs:{},artworks:{},revisions:{},exports:0,activeSeconds:0,quantity:0});}
  var rows=all.filter(function(r){var t=Date.parse(r.at);return t>=start&&t<=end&&(!filter||r.detail.bu===filter)&&(!brandFilter||r.detail.brand===brandFilter)&&(!userFilter||r.email===userFilter);}).sort(function(a,b){return String(a.at).localeCompare(String(b.at));});
  rows.forEach(function(r){
    var d=r.detail,k=d.jobKey,who=group(users,r.email),bu=group(bus,d.bu||'Unassigned'),month=group(months,new Date(Date.parse(r.at)+7*3600000).toISOString().slice(0,7));
    who.name=d.displayName||r.email;who.department=d.department||'Unassigned';who.bu=d.bu||'Unassigned';distinct[r.email]=true;
    if(r.action==='work.interval'){var bkey=r.email+'|'+d.bucket,used=activeBuckets[bkey]||0,n=Math.min(900-used,Number(d.activeSeconds)||0);activeBuckets[bkey]=used+n;active+=n;who.activeSeconds+=n;bu.activeSeconds+=n;month.activeSeconds+=n;return;}
    if(!k)return;
    [who,bu,month].forEach(function(g){g.jobs[k]=true;if(d.artworkReady)g.artworks[k]=true;if(r.revision>1)g.revisions[k+'|'+r.revision]=true;});
    jobs[k]=r;
    if(d.artworkReady)ready[k]=true;
    if(r.revision>1)rev[k+'|'+r.revision]=true;
    if(r.action==='job.approved'){approvals[k]=r; if(r.revision===1)first[k]=true;}
    if(r.action==='job.reopened'){delete approvals[k];delete first[k];revisionCauses['Reopened after approval']=(revisionCauses['Reopened after approval']||0)+1;}
    if(r.action==='artwork.export'){downloads++;who.exports++;bu.exports++;month.exports++;exportFormats[d.format]=(exportFormats[d.format]||0)+1;}
  });
  var qty=0,elapsed=0,elapsedCount=0;
  Object.keys(jobs).forEach(function(k){
    var r=jobs[k],d=r.detail,q=d.quantity==null?null:Number(d.quantity),currentApproval=approvals[k];
    if(q!=null){qty+=q;group(users,r.email).quantity+=q;group(bus,d.bu||'Unassigned').quantity+=q;group(months,new Date(Date.parse(r.at)+7*3600000).toISOString().slice(0,7)).quantity+=q;}
    methods[d.method||'Unassigned']=(methods[d.method||'Unassigned']||0)+1;
    var p=d.brand+' / '+d.product;products[p]=(products[p]||0)+1;
    var firstSave=firstSaveByJob[k];
    if(currentApproval&&firstSave&&Date.parse(currentApproval.detail.observedAt)>=Date.parse(firstSave.detail.observedAt)){elapsed+=(Date.parse(currentApproval.detail.observedAt)-Date.parse(firstSave.detail.observedAt))/1000;elapsedCount++;}
    jobDetails.push({jobId:r.jobId,jobKey:k,user:d.displayName||r.email,bu:d.bu,product:d.product,brand:d.brand,revision:r.revision,quantity:q,approved:!!currentApproval,updatedAt:r.at});
  });
  function summarize(g){return Object.keys(g).map(function(k){var o=g[k];return {key:k,name:o.name||k,department:o.department||'',bu:o.bu||'',jobs:Object.keys(o.jobs).length,artworks:Object.keys(o.artworks).length,revisions:Object.keys(o.revisions).length,exports:o.exports,quantity:o.quantity,activeSeconds:o.activeSeconds};}).sort(function(a,b){return b.jobs-a.jobs||a.key.localeCompare(b.key);});}
  var registered=demoSource.registered;
  return {from:since,to:until,registered:registered,demo:!!demoSource,demoJobCount:demoSource?100:0,scope:demoSource?'DEMO ONLY — 100 synthetic jobs; no production activity data accessed or written. All names, quantities, and events are fictional.':'Operational events from verified company accounts and Owner; no legacy local drafts; requested/recorded quantity, not actual production; approvals recorded in selected period; time estimated from observed work intervals',enabled:false,events:rows.length,
    totals:{users:Object.keys(distinct).length,jobs:Object.keys(jobs).length,artworks:Object.keys(ready).length,revisions:Object.keys(rev).length,approved:Object.keys(approvals).length,firstPass:Object.keys(first).length,exports:downloads,quantity:qty,activeSeconds:active,averageApprovalSeconds:elapsedCount?Math.round(elapsed/elapsedCount):null,approvalSample:elapsedCount},
    users:summarize(users),bus:summarize(bus),months:summarize(months).sort(function(a,b){return a.key.localeCompare(b.key);}),availableYears:Array.from(new Set(all.map(function(r){return new Date(Date.parse(r.at)+7*3600000).toISOString().slice(0,4);}))).sort(),availableBUs:Array.from(new Set(all.map(function(r){return r.detail.bu||'Unassigned';}))).sort(),availableBrands:Array.from(new Set(all.map(function(r){return r.detail.brand||'';}).filter(Boolean))).sort(),availableUsers:Array.from(new Set(all.map(function(r){return r.email;}))).sort().map(function(email){return {key:email,name:(all.find(function(r){return r.email===email;}).detail.displayName||email)};}),formats:exportFormats,methods:methods,products:products,revisionCauses:revisionCauses,details:jobDetails.slice(0,500),detailsTruncated:jobDetails.length>500};
}


export function guestDemoReport(filters,now=Date.now()){return summarizeGuestDemo(filters,analyticsDemoSource_(now));}
const members=[
 {id:'owner',name:'DEMO Owner',email:'owner@example.invalid',role:'Owner',status:'active',locked:true},
 {id:'admin',name:'DEMO Admin',email:'admin@example.invalid',role:'Admin',status:'active',locked:true},
 {id:'sales',name:'DEMO Sales',email:'sales@example.invalid',role:'Sales',status:'active'},
 {id:'designer',name:'DEMO Designer',email:'designer@example.invalid',role:'Designer',status:'active'},
 {id:'manager',name:'DEMO Manager',email:'manager@example.invalid',role:'Manager',status:'active'}
];
export function updateDemoMember(id,role){
 const member=members.find(m=>m.id===id);
 if(!member||member.locked||!['Sales','Designer','Manager'].includes(role))return false;
 member.role=role;return true;
}
export function demoMembersPage(){
 return '<main class="content-page"><div class="page-hero"><div><div class="eyebrow">SYSTEM ADMINISTRATION / DEMO</div><h1>จัดการสมาชิก · Admin-Demo</h1><p>สมาชิกสมมติเท่านั้น · ไม่อ่านทะเบียนสมาชิกจริง · Admin และ Owner ถูกล็อก</p></div><span class="pill pill-warning">DEMO ONLY</span></div><section class="panel"><div class="card-title-row"><h3>สมาชิกตัวอย่าง · '+members.length+' รายการ</h3></div><div class="table-wrap"><table class="jobs-table"><thead><tr><th>ชื่อ / อีเมลสมมติ</th><th>Role</th><th>สถานะ</th><th>จัดการ</th></tr></thead><tbody>'+members.map(m=>'<tr><td><b>'+m.name+'</b><small>'+m.email+'</small></td><td>'+(m.locked?m.role:'<select aria-label="Role '+m.name+'" data-demo-role="'+m.id+'">'+['Sales','Designer','Manager'].map(r=>'<option'+(r===m.role?' selected':'')+'>'+r+'</option>').join('')+'</select>')+'</td><td>Active</td><td>'+(m.locked?'<button class="outline-btn" disabled>Protected / Locked</button>':'<button class="outline-btn" data-action="demo-member-save" data-member="'+m.id+'">บันทึก Demo</button>')+'</td></tr>').join('')+'</tbody></table></div><p class="small-footnote">การแก้ Role มีผลเฉพาะตัวอย่างในหน้านี้ เมื่อ Refresh จะกลับค่าเดิม ไม่มีการสร้างสิทธิ์ Admin / Owner หรือเรียก Central Hub</p><button class="outline-btn" data-action="go-view" data-view="profile">กลับโปรไฟล์</button></section></main>';
}
