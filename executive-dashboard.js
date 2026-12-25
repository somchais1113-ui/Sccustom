import {zipFile} from './exporter.js?v=20261215-product-layout';
export function reportDates(now=new Date()){
  const day=new Date(now.getTime()+7*3600000).toISOString().slice(0,10);
  return {from:day.slice(0,7)+'-01',to:day,bu:'',brand:'',user:''};
}
export function demoReportDates(now=new Date()){
 const base=reportDates(now),y=Number(base.to.slice(0,4)),m=Number(base.to.slice(5,7));
 return {...base,from:new Date(Date.UTC(y,m-3,1)).toISOString().slice(0,10)};
}
// Calendar presets translate to the same authoritative date-range API (ICT).
const MONTHS=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
export function reportPeriod(year,month){
 const y=Number(year),m=month==='all'?0:Number(month);
 if(!Number.isInteger(y)||y<2000||y>2100||!Number.isInteger(m)||m<0||m>12||(!m&&month!=='all'))return null;
 if(m===0)return {from:`${y}-01-01`,to:`${y}-12-31`};
 const prefix=`${y}-${String(m).padStart(2,'0')}`;
 return {from:prefix+'-01',to:prefix+'-'+String(new Date(Date.UTC(y,m,0)).getUTCDate()).padStart(2,'0')};
}
export function reportPeriodSelection(from,to,now=new Date()){
 const today=new Date(now.getTime()+7*3600000).toISOString().slice(0,10),year=String(from||today).slice(0,4);
 const full=reportPeriod(year,'all');
 if(full&&full.from===from&&full.to===to)return {year,month:'all'};
 const month=String(Number(String(from||today).slice(5,7))),range=reportPeriod(year,month);
 if(range&&range.from===from&&(range.to===to||(to===today&&today.slice(0,7)===from.slice(0,7))))return {year,month};
 return {year:/^\d{4}$/.test(year)?year:today.slice(0,4),month:'custom'};
}
const esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const number=n=>Number(n||0).toLocaleString('en-US');
const minutes=n=>n==null?'—':number(Math.round(n/60))+' นาที';
const option=(v,selected,label=v)=>'<option value="'+esc(v)+'"'+(v===selected?' selected':'')+'>'+esc(label)+'</option>';
function bars(rows,label){
  const max=Math.max(1,...rows.map(r=>r.jobs));
  return rows.length?rows.slice(0,12).map(r=>'<div class="exec-bar-row"><span>'+esc(r.key)+'</span><div class="exec-bar-track" aria-hidden="true"><i style="width:'+Math.round(r.jobs/max*100)+'%"></i></div><strong>'+number(r.jobs)+'</strong></div>').join(''):'<p class="exec-empty">'+esc(label)+'</p>';
}
function table(rows,heads,cells){return '<div class="exec-table-scroll"><table class="exec-table"><thead><tr>'+heads.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+cells(r).map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
export function executiveDashboard(data,filters,status='idle',error='',demo=!!data?.demo){
  const t=data?.totals||{},ready=status==='ready'&&data,card=(name,value,hint,cls)=>'<article class="exec-stat '+cls+'"><small>'+name+'</small><strong>'+esc(ready?value:'—')+'</strong><span>'+hint+'</span></article>';
  const options=(values,key,name)=>'<label>'+name+'<select name="'+key+'">'+option('',filters[key],'ทั้งหมด')+(values||[]).map(v=>typeof v==='string'?option(v,filters[key]):option(v.key,filters[key],v.name)).join('')+'</select></label>';
  const report=ready?data:null;
  const preset=reportPeriodSelection(filters.from,filters.to);
  const currentYear=Number(reportDates().to.slice(0,4));
  const years=[...new Set([currentYear+1,currentYear,currentYear-1,currentYear-2,currentYear-3,Number(preset.year),...(data?.availableYears||[]).map(Number)])].filter(y=>Number.isInteger(y)&&y>=2000&&y<=2100).sort((a,b)=>b-a);
  const yearOptions=years.map(y=>option(String(y),preset.year,String(y))).join('');
  const monthOptions=option('all',preset.month,'ทั้งปี')+MONTHS.map((name,i)=>option(String(i+1),preset.month,name)).join('')+option('custom',preset.month,'กำหนดช่วงเอง');
  let html='<main class="content-page executive-page" data-executive-dashboard><header class="exec-heading"><div><div class="eyebrow">WORKFLOW ANALYTICS / CENTRAL HUB</div><h1>Executive Dashboard</h1><p>ภาพรวมการใช้งานจริงและผลงานของทีม · เฉพาะบัญชีบริษัทที่ยืนยันแล้ว</p></div><div class="exec-actions"><button type="button" class="outline-btn exec-demo-button" data-action="executive-toggle-demo" aria-pressed="'+(demo?'true':'false')+'">'+(demo?'Reset Demo / กลับข้อมูลจริง':'Demo 100 งาน')+'</button><button type="button" class="outline-btn" data-action="executive-check-identity">ตรวจสอบบัญชีสำหรับสถิติ</button><button type="button" class="outline-btn" data-action="executive-refresh">อัปเดตข้อมูล</button><button type="button" class="outline-btn" data-action="executive-csv" '+(ready?'':'disabled')+'>Export CSV</button><button type="button" class="outline-btn" data-action="executive-xlsx" '+(ready?'':'disabled')+'>Excel (.xlsx)</button><button type="button" class="outline-btn" data-action="executive-print" '+(ready?'':'disabled')+'>Print / PDF</button></div></header>';
  if(demo)html+='<section class="exec-demo-banner" role="status"><strong>DEMO MODE · ข้อมูลจำลอง 100 งาน</strong><span>ทุกชื่อ จำนวน และกิจกรรมเป็นข้อมูลสมมติ · ไม่ได้บันทึกลงฐานข้อมูลจริง · Filter และ Export ใช้ระบบคำนวณเดียวกับรายงานจริง</span></section>';
  html+='<form class="exec-filter panel exec-period-filter" id="executive-filter"><div class="exec-filter-caption"><strong>ช่วงรายงาน</strong><span>เลือกปี/เดือน หรือระบุวันที่เอง แล้วกดแสดงผล</span></div><div class="exec-period-row"><label>ปี (ค.ศ.)<select name="year" aria-label="ปี">'+yearOptions+'</select></label><label>เดือน<select name="month" aria-label="เดือน">'+monthOptions+'</select></label><label>เริ่มต้น<input name="from" type="date" value="'+esc(filters.from)+'" required></label><label>สิ้นสุด<input name="to" type="date" value="'+esc(filters.to)+'" required></label></div><div class="exec-dimension-row">'+options(data?.availableBUs,'bu','BU')+options(data?.availableBrands,'brand','แบรนด์')+options(data?.availableUsers,'user','ผู้ใช้งาน')+'<button class="primary-btn" type="submit">แสดงผล</button></div></form>';
  html+='<p class="exec-period-summary" aria-label="ช่วงข้อมูลที่แสดง">ช่วงข้อมูล: '+esc((report?.from||filters.from)||'—')+' ถึง '+esc((report?.to||filters.to)||'—')+' · เวลาไทย (ICT)</p>';
  if(status==='loading')html+='<div class="exec-message" role="status">กำลังเรียกข้อมูลจาก Central Hub…</div>';
  else if(status==='error')html+='<div class="exec-message exec-warning" role="alert">ยังไม่สามารถโหลดข้อมูลกลางได้: '+esc(error)+' · ไม่ใช้ข้อมูลในเบราว์เซอร์แทนตัวเลของค์กร</div>';
  else if(!ready)html+='<div class="exec-message" role="status">เลือกช่วงเวลาเพื่อเรียกข้อมูลกลาง</div>';
  else if(!demo&&!data.enabled)html+='<div class="exec-message exec-warning">ระบบบันทึกสถิติกลางยังไม่ได้เปิดใช้งาน · ตัวเลขนี้เป็นเฉพาะเหตุการณ์ที่บันทึกแล้ว</div>';
  else if(!data.events)html+='<div class="exec-message">'+(demo?'ไม่มีข้อมูลจำลองตรงช่วงหรือเงื่อนไขนี้':'ยังไม่มีเหตุการณ์ที่ยืนยันแล้วในช่วงเวลานี้')+'</div>';
  html+='<div class="exec-stat-grid">'+card('Active users',number(t.users),'บัญชีไม่ซ้ำในช่วงเวลา','blue')+card('Total jobs',number(t.jobs),'งานที่มีเหตุการณ์จริง','purple')+card('Artwork ready',number(t.artworks),'งานที่มี Artwork พร้อมในระบบ','green')+card('Revisions',number(t.revisions),'เวอร์ชันมากกว่า V.1 ไม่ซ้ำ','orange')+card('Recorded QTY',number(t.quantity),'จำนวนที่บันทึกในแบบ ไม่ใช่ยอดผลิต','purple')+card('Avg. approval time',minutes(t.averageApprovalSeconds),'ระยะตั้งแต่ Save จนบันทึกอนุมัติ','blue')+card('Active editing',minutes(t.activeSeconds),'เวลาใช้งานโดยประมาณ','green')+card('Export events',number(t.exports),'เหตุการณ์ส่งออก/สั่งพิมพ์','orange')+'</div>';
  html+='<section class="exec-chart-grid"><article class="panel"><h2>Monthly Trend</h2>'+bars(report?.months||[],'ยังไม่มีข้อมูลรายเดือน')+'</article><article class="panel"><h2>BU Performance</h2>'+bars(report?.bus||[],'ยังไม่มีข้อมูล BU')+'</article><article class="panel"><h2>Approval in period</h2><p class="exec-big">'+esc(ready?number(t.approved):'—')+' / '+esc(ready?number(t.jobs):'—')+'</p><p>First-pass V.1: '+esc(ready?number(t.firstPass):'—')+' งาน · สถานะจากการบันทึกในแอป ไม่ใช่ลายเซ็นหรือการยืนยันโรงงาน</p></article><article class="panel"><h2>Production method</h2>'+bars(Object.entries(report?.methods||{}).map(([key,jobs])=>({key,jobs})),'ยังไม่มีข้อมูลเทคนิค')+'</article></section>';
  html+='<section class="exec-chart-grid"><article class="panel"><h2>Top Products</h2>'+bars(Object.entries(report?.products||{}).map(([key,jobs])=>({key,jobs})).sort((a,b)=>b.jobs-a.jobs),'ยังไม่มีข้อมูลสินค้า')+'</article><article class="panel"><h2>Export Formats</h2>'+bars(Object.entries(report?.formats||{}).map(([key,jobs])=>({key,jobs})).sort((a,b)=>b.jobs-a.jobs),'ยังไม่มีข้อมูลการส่งออก')+'</article><article class="panel"><h2>Revision Signals</h2>'+bars(Object.entries(report?.revisionCauses||{}).map(([key,jobs])=>({key,jobs})),'ยังไม่มีการเปิดงานใหม่หลังอนุมัติ')+'<p class="exec-footnote">เหตุผลจากลูกค้าหรือฝ่ายอื่นยังไม่ได้เก็บแบบมีโครงสร้าง</p></article></section>';
  html+='<section class="panel exec-report-table"><h2>User Performance</h2>'+table(report?.users||[],['ผู้ใช้งาน','BU','Jobs','AW','Rev.','Exports','QTY','Active time'],r=>[r.name,r.bu,r.jobs,r.artworks,r.revisions,r.exports,number(r.quantity),minutes(r.activeSeconds)])+'</section>';
  html+='<section class="panel exec-report-table"><h2>Detailed Jobs</h2><p>อ้างอิงรายการที่มีเหตุการณ์ในช่วงเวลา · จำนวนชิ้นอาจยังไม่ยืนยัน · แสดงสูงสุด 500 รายการ</p>'+table(report?.details||[],['Job ID','ผู้ดำเนินงาน','BU','แบรนด์ / สินค้า','Revision','QTY','อนุมัติในช่วง','อัปเดต'],r=>[r.jobId,r.user,r.bu,r.brand+' / '+r.product,r.revision,r.quantity==null?'—':number(r.quantity),r.approved?'บันทึกแล้ว':'ไม่พบในช่วง',r.updatedAt])+ '</section>';
  if(!demo&&ready&&data.registered?.length)html+='<details class="panel exec-report-table"><summary>กำหนด BU ของสมาชิก (Admin / Owner)</summary><p>เปลี่ยนเฉพาะป้าย BU สำหรับเหตุการณ์ใหม่ ไม่เปลี่ยนสิทธิ์ และไม่แก้ข้อมูลย้อนหลัง</p><form class="exec-filter" id="executive-bu"><label>สมาชิก<select name="email">'+data.registered.map(u=>option(u.email,'',u.name+' · '+u.email+' · '+(u.bu||'ยังไม่กำหนด'))).join('')+'</select></label><label>BU<input name="bu" maxlength="100" placeholder="ชื่อ BU (เว้นว่างเพื่อล้าง)"></label><button type="submit" class="primary-btn" '+(data.enabled?'':'disabled')+'>บันทึก BU</button></form></details>';
  html+=demo?'<p class="exec-footnote">DEMO ONLY · ไม่ใช่สถิติของพนักงานหรือยอดผลิตจริง · กด Reset Demo เพื่อกลับไปดูฐานข้อมูลจริง</p></main>':'<p class="exec-footnote">เฉพาะข้อมูลที่ Central Hub รับแล้ว ไม่รวม Guest, ข้อมูลในเครื่องก่อนเริ่มเก็บ, งานภายนอก หรือช่วงที่ไม่มี credential · ไม่มีการบันทึกเนื้อหางานและปุ่มที่พิมพ์ · ไม่ใช้ตัวเลขอย่างเดียวประเมินพนักงาน</p></main>';
  return html;
}
export function executiveCsv(data){
  const scrub=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
  const rows=[['Job ID','ผู้ดำเนินงาน','BU','Brand','Product','Revision','Recorded quantity','Approved in period','Updated'],...(data?.details||[]).map(r=>[r.jobId,r.user,r.bu,r.brand,r.product,r.revision,r.quantity??'',r.approved?'Yes':'No',r.updatedAt])];
  if(data?.demo){rows[0].push('Data scope');for(let i=1;i<rows.length;i++)rows[i].push('DEMO ONLY – synthetic');}
  return '\uFEFF'+rows.map(row=>row.map(scrub).join(',')).join('\r\n');
}

// Minimal standards-based Office Open XML workbook. Values are inline string or
// numeric cells, never executable formulas. Reuse the application's ZIP utility.
const xmlEscape=v=>String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const xmlHead='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
function sheetXml(rows){
 return xmlHead+'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>{
 const ref=String.fromCharCode(65+j)+(i+1);
 return typeof v==='number'&&Number.isFinite(v)?'<c r="'+ref+'"><v>'+v+'</v></c>':'<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xmlEscape(v)+'</t></is></c>';
 }).join('')+'</row>').join('')+'</sheetData></worksheet>';
}
export function executiveXlsx(data){
 const tables=[
  ['Summary',[['Metric','Value'],['Period start',data.from],['Period end',data.to],['Scope',data.scope],['Detailed rows truncated',data.detailsTruncated?'YES - narrow the report period':'No'],...Object.entries(data.totals||{})]],
  ['Users',[['User','BU','Department','Jobs','Artwork','Revisions','Exports','Recorded QTY','Active seconds'],...(data.users||[]).map(r=>[r.name,r.bu,r.department,r.jobs,r.artworks,r.revisions,r.exports,r.quantity,r.activeSeconds])]],
  ['BU',[['BU','Jobs','Artwork','Revisions','Exports','Recorded QTY','Active seconds'],...(data.bus||[]).map(r=>[r.key,r.jobs,r.artworks,r.revisions,r.exports,r.quantity,r.activeSeconds])]],
  ['Jobs',[['Job ID','User','BU','Brand','Product','Revision','Recorded quantity','Approved in period','Timestamp'],...(data.details||[]).map(r=>[r.jobId,r.user,r.bu,r.brand,r.product,r.revision,r.quantity??'',r.approved?'Yes':'No',r.updatedAt])]]
 ];
 const ns='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pack='http://schemas.openxmlformats.org/package/2006/relationships';
 const files=[
 ['[Content_Types].xml',xmlHead+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+tables.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'],
 ['_rels/.rels',xmlHead+'<Relationships xmlns="'+pack+'"><Relationship Id="rId1" Type="'+ns+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
 ['xl/workbook.xml',xmlHead+'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="'+ns+'"><sheets>'+tables.map((s,i)=>'<sheet name="'+s[0]+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'],
 ['xl/_rels/workbook.xml.rels',xmlHead+'<Relationships xmlns="'+pack+'">'+tables.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+ns+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'</Relationships>'],
 ...tables.map((s,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',sheetXml(s[1])])
 ];
 return new Blob([zipFile(files)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
