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
// Semantic palette: work volume / artwork / approvals / revisions / output.
const INK={jobs:'#2563eb',artwork:'#0d9488',approved:'#16834b',revision:'#d97706',export:'#7456bf',neutral:'#94a3b8'};
const CATEGORIES=['#2563eb','#0d9488','#d97706','#7456bf','#64748b','#c24164','#0891b2','#39566f'];
const nval=value=>Number.isFinite(Number(value))?Math.max(0,Number(value)):0;
const percent=(n,d)=>d>0?Math.round(n/d*100):0;
const briefMonth=key=>{const parts=String(key).split('-');return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(parts[1])-1]+' '+parts[0];};
const sorted=(rows,key='jobs')=>[...(rows||[])].sort((a,b)=>nval(b[key])-nval(a[key])||String(a.key).localeCompare(String(b.key)));
function axisTop(max){
 if(max<=4)return 4;
 const rough=max/4,base=10**Math.floor(Math.log10(rough)),step=[1,2,2.5,5,10].map(v=>v*base).find(v=>v>=rough)||base*10;
 return step*4;
}
function chartEmpty(title='ยังไม่มีข้อมูลในช่วงที่เลือก'){return '<div class="exec-chart-empty"><span aria-hidden="true">▱</span><p>'+esc(title)+'</p></div>';}
function chartHeader(title,sub,tag=''){return '<header class="exec-panel-head"><div><h2>'+esc(title)+'</h2><p>'+esc(sub)+'</p></div>'+(tag?'<span class="exec-chart-tag">'+esc(tag)+'</span>':'')+'</header>';}
function legend(items){return '<div class="exec-legend">'+items.map(x=>'<span><i style="--swatch:'+x.color+'"></i>'+esc(x.label)+'</span>').join('')+'</div>';}
function monthRows(report){
 if(!report?.months?.length)return [];
 const byKey=new Map(report.months.map(r=>[r.key,r]));
 const from=String(report.from||report.months[0].key+'-01'),to=String(report.to||report.months.at(-1).key+'-28');
 const a=from.slice(0,7).split('-').map(Number),b=to.slice(0,7).split('-').map(Number);
 const today=reportDates().to.slice(0,7),out=[];
 if(a.length!==2||b.length!==2||![...a,...b].every(Number.isFinite))return sorted(report.months).sort((x,y)=>x.key.localeCompare(y.key));
 for(let k=a[0]*12+a[1]-1;k<=b[0]*12+b[1]-1&&out.length<13;k++){
  const y=Math.floor(k/12),m=k%12+1,key=String(y)+'-'+String(m).padStart(2,'0');
  if(key>today&&!byKey.has(key))continue;
  const range=reportPeriod(y,String(m));
  const partial=!!range&&(from>range.from||to<range.to||(!report.demo&&reportDates().to<range.to));
  out.push({...byKey.get(key),key,partial});
 }
 return out;
}
function monthlyChart(report){
 const rows=monthRows(report);
 if(!rows.some(r=>nval(r.jobs)||nval(r.artworks)||nval(r.exports)))return chartEmpty('ยังไม่มีข้อมูลรายเดือน');
 const series=[{key:'jobs',label:'งาน',color:INK.jobs},{key:'artworks',label:'Artwork พร้อม',color:INK.artwork},{key:'exports',label:'Export',color:INK.export}];
 const max=axisTop(Math.max(...rows.flatMap(r=>series.map(a=>nval(r[a.key])))));
 const width=Math.max(560,rows.length*90+70),height=270,left=52,right=18,top=22,bottom=58,plot=height-top-bottom,band=(width-left-right)/rows.length,bw=Math.min(27,(band-12)/3.8),gap=4;
 const ticks=Array.from({length:5},(_,i)=>max*i/4);
 const grid=ticks.map(v=>{const y=top+plot-plot*v/max;return '<line class="exec-gridline" x1="'+left+'" y1="'+y+'" x2="'+(width-right)+'" y2="'+y+'"/><text class="exec-axis" x="'+(left-8)+'" y="'+(y+4)+'" text-anchor="end">'+esc(number(Math.round(v*10)/10))+'</text>';}).join('');
 const groups=rows.map((r,i)=>{const cx=left+band*(i+.5),base=top+plot;const bars=series.map((m,j)=>{const val=nval(r[m.key]),h=plot*val/max,x=cx-(3*bw+2*gap)/2+j*(bw+gap),y=base-h,title=briefMonth(r.key)+' · '+m.label+' '+number(val);return '<g tabindex="0" class="exec-svg-point" role="img" aria-label="'+esc(title)+'"><title>'+esc(title)+'</title><rect x="'+x+'" y="'+y+'" width="'+bw+'" height="'+h+'" rx="3" fill="'+m.color+'"/>'+(val&&rows.length<=6?'<text class="exec-bar-value" text-anchor="middle" x="'+(x+bw/2)+'" y="'+Math.max(13,y-5)+'">'+number(val)+'</text>':'')+'</g>';}).join('');
 return bars+'<text class="exec-axis" text-anchor="middle" x="'+cx+'" y="'+(base+18)+'">'+esc(briefMonth(r.key).split(' ')[0])+'</text><text class="exec-axis exec-year-label" text-anchor="middle" x="'+cx+'" y="'+(base+35)+'">'+esc(r.key.slice(0,4)+(r.partial?' *':''))+'</text>';}).join('');
 const leader=sorted(rows)[0],complete=rows.filter(r=>!r.partial),last=complete.at(-1),prev=complete.at(-2);
 const comparison=prev&&last&&nval(prev.jobs)>0
   ?briefMonth(last.key).split(' ')[0]+' vs '+briefMonth(prev.key).split(' ')[0]+' · '+(nval(last.jobs)-nval(prev.jobs)>=0?'+':'')+Math.round((nval(last.jobs)-nval(prev.jobs))/nval(prev.jobs)*100)+'% ('+number(last.jobs)+' / '+number(prev.jobs)+')'
   :'ยังไม่มีสองเดือนเต็มที่เทียบกันได้';
 return legend(series)+'<div class="exec-svg-scroll"><svg class="exec-month-svg" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="กราฟแท่งเปรียบเทียบงาน Artwork และ Export รายเดือน" style="min-width:'+(rows.length<=3?0:Math.max(430,rows.length*77))+'px"><title>กราฟรายเดือน</title>'+grid+groups+'</svg></div>'+(rows.length>3?'<p class="exec-chart-scroll-hint">เลื่อนกราฟซ้าย–ขวาเพื่อดูทุกเดือน →</p>':'')+'<div class="exec-chart-insights"><span><small>เดือนที่มีงานสูงสุด</small><b>'+esc(briefMonth(leader.key))+' · '+number(leader.jobs)+' งาน</b></span><span><small>เดือนเต็มล่าสุดเทียบเดือนเต็มก่อนหน้า</small><b>'+esc(comparison)+'</b></span></div><p class="exec-chart-note">* เดือนที่ช่วงข้อมูลไม่เต็มเดือน · จำนวนงานและ Artwork อาจซ้ำข้ามเดือน · Export เป็นจำนวนเหตุการณ์ ไม่ใช่จำนวนงาน</p>';
}
function ringChart(items,total,label,center){
 const all=items.filter(x=>nval(x.value)>0);
 if(!total||!all.length)return chartEmpty();
 let offset=0;const radius=57;
 const rings=all.map(x=>{const p=nval(x.value)/total*100,dash=Math.min(100,p),o=offset;offset+=dash;const text=x.label+' '+number(x.value)+' ('+percent(x.value,total)+'%)';return '<circle tabindex="0" role="img" aria-label="'+esc(text)+'" class="exec-ring-point" cx="76" cy="76" r="'+radius+'" pathLength="100" fill="none" stroke="'+x.color+'" stroke-width="22" stroke-dasharray="'+dash+' '+(100-dash)+'" stroke-dashoffset="'+(-o)+'" transform="rotate(-90 76 76)"><title>'+esc(text)+'</title></circle>';}).join('');
 return '<div class="exec-ring-layout"><svg class="exec-ring" viewBox="0 0 152 152" role="img" aria-label="'+esc(label)+'"><circle cx="76" cy="76" r="'+radius+'" fill="none" stroke="var(--exec-track)" stroke-width="22"/>'+rings+'<text x="76" y="74" class="exec-ring-value" text-anchor="middle">'+esc(center)+'</text><text x="76" y="93" class="exec-ring-caption" text-anchor="middle">'+esc(label)+'</text></svg><div class="exec-ring-labels">'+items.map(x=>'<div class="exec-ring-row"><i style="--swatch:'+x.color+'"></i><span>'+esc(x.label)+'</span><b>'+esc(number(x.value))+'</b><small>'+percent(x.value,total)+'%</small></div>').join('')+'</div></div>';
}
function approvalChart(total){
 const jobs=nval(total?.jobs),approved=nval(total?.approved),first=nval(total?.firstPass);
 if(approved>jobs)return chartEmpty('จำนวนอนุมัติเกินจำนวนงาน กรุณาตรวจสอบข้อมูล');
 return jobs?ringChart([{label:'บันทึกอนุมัติแล้ว',value:approved,color:INK.approved},{label:'ไม่พบอนุมัติในช่วง',value:jobs-approved,color:'#cbd5e1'}],jobs,'Approved',percent(approved,jobs)+'%')+
 '<div class="exec-approval-summary"><div><small>อนุมัติในช่วง</small><strong>'+number(approved)+' / '+number(jobs)+'</strong></div><div><small>First-pass V.1</small><strong>'+number(first)+' งาน</strong></div></div><p class="exec-chart-note">สถานะจากแอป ไม่ใช่ลายเซ็นหรือการยืนยันผลิต</p>':chartEmpty('ยังไม่มีงานในช่วงที่เลือก');
}
function ranking(rows,{key='jobs',limit=6,color=INK.jobs,label='งาน',secondary=null,name=r=>r.name||r.key,unit='งาน'}={}){
 const all=sorted(rows,key),top=all.slice(0,limit);
 if(!all.some(r=>nval(r[key])>0))return chartEmpty();
 const max=axisTop(Math.max(...all.map(r=>Math.max(nval(r[key]),secondary?nval(r[secondary.key]):0))));
 const output=top.map((r,i)=>{const a=nval(r[key]),b=secondary?nval(r[secondary.key]):0,n=name(r),title=n+' · '+label+' '+number(a)+(secondary?' · '+secondary.label+' '+number(b):'');return '<div class="exec-rank-row" tabindex="0" title="'+esc(title)+'"><span class="exec-rank-index">'+String(i+1).padStart(2,'0')+'</span><div class="exec-rank-main"><div class="exec-rank-name">'+esc(n)+'</div><div class="exec-rank-track"><i style="--width:'+100*a/max+'%;--bar:'+color+'"></i></div>'+(secondary?'<div class="exec-rank-track exec-rank-secondary"><i style="--width:'+100*b/max+'%;--bar:'+secondary.color+'"></i></div>':'')+'</div><div class="exec-rank-values"><strong>'+number(a)+'</strong>'+(secondary?'<small>'+number(b)+'</small>':'')+'</div></div>';}).join('');
 return (secondary?legend([{label,color},{label:secondary.label,color:secondary.color}]):'')+'<div class="exec-rank-list">'+output+'</div><div class="exec-rank-axis"><span>0</span><span>'+number(max/2)+'</span><span>'+number(max)+' '+esc(unit)+'</span></div>'+(all.length>limit?'<p class="exec-chart-note">แสดง '+limit+' จาก '+all.length+' รายการ · เรียงตาม '+esc(label)+'</p>':'');
}
const CATEGORY_COLORS={'Silkscreen':'#2563eb','Engraving':'#0d9488','Folder':'#d97706','Sleeve':'#7456bf','draft-pdf':'#7456bf','draft-png':'#0891b2','production-svg':'#2563eb','production-zip':'#d97706'};
function categoryItems(obj,format=x=>x){
 const stable=key=>CATEGORY_COLORS[key]||CATEGORIES[Array.from(key).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0)%CATEGORIES.length];
 return Object.entries(obj||{}).map(([key,v])=>({key,label:format(key),value:nval(v),color:stable(key)})).sort((a,b)=>b.value-a.value||a.key.localeCompare(b.key));
}
function mixChart(obj,label,format){
 const items=categoryItems(obj,format),total=items.reduce((n,x)=>n+x.value,0);
 if(!total)return chartEmpty();
 return '<div class="exec-mixbar" role="img" aria-label="'+esc(label)+'">'+items.map(x=>'<span tabindex="0" title="'+esc(x.label+' '+number(x.value)+' ('+percent(x.value,total)+'%)')+'" style="--mix:'+x.color+';flex-basis:'+100*x.value/total+'%"></span>').join('')+'</div><div class="exec-mixlist">'+items.map(x=>'<div><i style="--swatch:'+x.color+'"></i><span>'+esc(x.label)+'</span><b>'+number(x.value)+'</b><small>'+percent(x.value,total)+'%</small></div>').join('')+'</div>';
}
function shortDemoName(s){return String(s).replace(/^DEMO BU • /,'').replace(/^DEMO /,'').replace(/ \/ DEMO SKU /,' / SKU ');}
const USER_METRICS={jobs:{label:'งาน',color:INK.jobs,unit:'งาน'},artworks:{label:'Artwork',color:INK.artwork,unit:'งาน'},revisions:{label:'Revision',color:INK.revision,unit:'เวอร์ชัน'},exports:{label:'Export',color:INK.export,unit:'ครั้ง'},activeSeconds:{label:'เวลาแก้ไข',color:'#64748b',unit:'วินาที'}};
function table(rows,heads,cells){return '<div class="exec-table-scroll"><table class="exec-table"><thead><tr>'+heads.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+cells(r).map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
export function executiveDashboard(data,filters,status='idle',error='',demo=!!data?.demo,userMetric='jobs',guestMode=false){
  const t=data?.totals||{},ready=status==='ready'&&data,card=(name,value,hint,cls,icon)=>'<article class="exec-stat exec-metric-'+cls+'"><div class="exec-stat-head"><small>'+name+'</small><span class="exec-metric-icon" aria-hidden="true">'+icon+'</span></div><strong>'+esc(ready?value:'—')+'</strong><span>'+hint+'</span></article>';
  const options=(values,key,name)=>'<label>'+name+'<select name="'+key+'">'+option('',filters[key],'ทั้งหมด')+(values||[]).map(v=>typeof v==='string'?option(v,filters[key]):option(v.key,filters[key],v.name)).join('')+'</select></label>';
  const report=ready?data:null;
  const preset=reportPeriodSelection(filters.from,filters.to);
  const currentYear=Number(reportDates().to.slice(0,4));
  const years=[...new Set([currentYear+1,currentYear,currentYear-1,currentYear-2,currentYear-3,Number(preset.year),...(data?.availableYears||[]).map(Number)])].filter(y=>Number.isInteger(y)&&y>=2000&&y<=2100).sort((a,b)=>b-a);
  const yearOptions=years.map(y=>option(String(y),preset.year,String(y))).join('');
  const monthOptions=option('all',preset.month,'ทั้งปี')+MONTHS.map((name,i)=>option(String(i+1),preset.month,name)).join('')+option('custom',preset.month,'กำหนดช่วงเอง');
  let html='<main class="content-page executive-page" data-executive-dashboard><header class="exec-heading"><div><div class="eyebrow">WORKFLOW ANALYTICS / CENTRAL HUB</div><h1>Executive Dashboard</h1><p>'+(guestMode?'Executive Dashboard · ข้อมูลสมมติสำหรับ Guest (Admin-Demo)':'ภาพรวมการใช้งานจริงและผลงานของทีม · เฉพาะบัญชีบริษัทที่ยืนยันแล้ว')+'</p></div><div class="exec-actions"><button type="button" class="outline-btn exec-demo-button" data-action="executive-toggle-demo" aria-pressed="'+(demo?'true':'false')+'">'+(guestMode?'Reset Demo':demo?'Reset Demo / กลับข้อมูลจริง':'Demo 100 งาน')+'</button>'+(guestMode?'':'<button type="button" class="outline-btn" data-action="executive-check-identity">ตรวจสอบบัญชีสำหรับสถิติ</button>')+'<button type="button" class="outline-btn" data-action="executive-refresh">อัปเดตข้อมูล</button><button type="button" class="outline-btn" data-action="executive-csv" '+(ready?'':'disabled')+'>Export CSV</button><button type="button" class="outline-btn" data-action="executive-xlsx" '+(ready?'':'disabled')+'>Excel (.xlsx)</button><button type="button" class="outline-btn" data-action="executive-print" '+(ready?'':'disabled')+'>Print / PDF</button></div></header>';
  if(demo)html+='<section class="exec-demo-banner" role="status"><strong>DEMO MODE · ข้อมูลจำลอง 100 งาน</strong><span>ทุกชื่อ จำนวน และกิจกรรมเป็นข้อมูลสมมติ · ไม่ได้บันทึกลงฐานข้อมูลจริง · Filter และ Export ใช้ระบบคำนวณเดียวกับรายงานจริง</span></section>';
  html+='<form class="exec-filter panel exec-period-filter" id="executive-filter"><div class="exec-filter-caption"><strong>ช่วงรายงาน</strong><span>เลือกปี/เดือน หรือระบุวันที่เอง แล้วกดแสดงผล</span></div><div class="exec-period-row"><label>ปี (ค.ศ.)<select name="year" aria-label="ปี">'+yearOptions+'</select></label><label>เดือน<select name="month" aria-label="เดือน">'+monthOptions+'</select></label><label>เริ่มต้น<input name="from" type="date" value="'+esc(filters.from)+'" required></label><label>สิ้นสุด<input name="to" type="date" value="'+esc(filters.to)+'" required></label></div><div class="exec-dimension-row">'+options(data?.availableBUs,'bu','BU')+options(data?.availableBrands,'brand','แบรนด์')+options(data?.availableUsers,'user','ผู้ใช้งาน')+'<button class="primary-btn" type="submit">แสดงผล</button></div></form>';
  html+='<p class="exec-period-summary" aria-label="ช่วงข้อมูลที่แสดง">ช่วงข้อมูล: '+esc((report?.from||filters.from)||'—')+' ถึง '+esc((report?.to||filters.to)||'—')+' · เวลาไทย (ICT)</p>';
  if(status==='loading')html+='<div class="exec-message" role="status">กำลังเรียกข้อมูลจาก Central Hub…</div>';
  else if(status==='error')html+='<div class="exec-message exec-warning" role="alert">ยังไม่สามารถโหลดข้อมูลกลางได้: '+esc(error)+' · ไม่ใช้ข้อมูลในเบราว์เซอร์แทนตัวเลของค์กร</div>';
  else if(!ready)html+='<div class="exec-message" role="status">เลือกช่วงเวลาเพื่อเรียกข้อมูลกลาง</div>';
  else if(!demo&&!data.enabled)html+='<div class="exec-message exec-warning">ระบบบันทึกสถิติกลางยังไม่ได้เปิดใช้งาน · ตัวเลขนี้เป็นเฉพาะเหตุการณ์ที่บันทึกแล้ว</div>';
  else if(!data.events)html+='<div class="exec-message">'+(demo?'ไม่มีข้อมูลจำลองตรงช่วงหรือเงื่อนไขนี้':'ยังไม่มีเหตุการณ์ที่ยืนยันแล้วในช่วงเวลานี้')+'</div>';
  html+='<div class="exec-section-heading"><div><h2>ภาพรวมการทำงาน</h2><p>ตัวชี้วัดสำคัญตามช่วงข้อมูลที่เลือก</p></div><span class="exec-section-chip">'+(demo?'DEMO DATA':'CENTRAL HUB')+'</span></div>';
  html+='<div class="exec-stat-grid">'+card('Total jobs',number(t.jobs),'งานที่มีเหตุการณ์ในช่วง','jobs','▦')+card('Artwork ready',number(t.artworks),'งานที่มี Artwork พร้อม','artwork','✓')+card('Revisions',number(t.revisions),'เวอร์ชัน V.2 ขึ้นไป ไม่ซ้ำ','revision','↻')+card('Active users',number(t.users),'บัญชีไม่ซ้ำในช่วงเวลา','users','◉')+card('Recorded QTY',number(t.quantity),'จำนวนที่บันทึก ไม่ใช่ยอดผลิต','quantity','#')+card('Avg. approval time',minutes(t.averageApprovalSeconds),'Save ถึงบันทึกอนุมัติ','approval','◷')+card('Active editing',minutes(t.activeSeconds),'เวลาแก้ไขโดยประมาณ','time','◴')+card('Export events',number(t.exports),'เหตุการณ์ส่งออก/สั่งพิมพ์','export','↗')+'</div>';
  html+='<div class="exec-section-heading"><div><h2>วิเคราะห์และเปรียบเทียบ</h2><p>ดูแนวโน้ม ปริมาณงาน คุณภาพการดำเนินงาน และประเภทงาน</p></div></div>';
  html+='<section class="exec-analytics-grid"><article class="panel exec-chart-panel exec-span-8">'+chartHeader('Monthly workload','เปรียบเทียบปริมาณงาน Artwork พร้อม และการ Export รายเดือน','COUNT')+monthlyChart(report)+'</article><article class="panel exec-chart-panel exec-span-4">'+chartHeader('Approval status','สัดส่วนงานที่มีการบันทึกอนุมัติ','% OF JOBS')+approvalChart(report?.totals)+'</article>';
  html+='<article class="panel exec-chart-panel exec-span-7">'+chartHeader('BU comparison','เปรียบเทียบงานและ Artwork ตาม BU','TOP BU')+ranking(report?.bus,{secondary:{key:'artworks',label:'Artwork พร้อม',color:INK.artwork},name:r=>demo?shortDemoName(r.key):r.key})+'<p class="exec-chart-note">งานเดียวอาจเกี่ยวข้องหลาย BU จึงไม่บวกยอดข้ามกลุ่มเป็นยอดรวมองค์กร</p>'+(report?.bus?.length?'<details class="exec-chart-detail"><summary>ดูตัวเลข BU ทั้งหมด</summary>'+table(sorted(report.bus),['BU','Jobs','AW','Rev.','Exports','QTY'],r=>[r.key,r.jobs,r.artworks,r.revisions,r.exports,number(r.quantity)])+'</details>':'')+'</article><article class="panel exec-chart-panel exec-span-5">'+chartHeader('Production mix','สัดส่วนเทคนิคจากงานในช่วงที่เลือก','JOB SHARE')+mixChart(report?.methods,'สัดส่วนเทคนิคการผลิต')+'</article>';
  const productRows=Object.entries(report?.products||{}).map(([key,jobs])=>({key,jobs}));
  const formats=categoryItems(report?.formats,x=>({'draft-png':'Draft PNG','draft-pdf':'Draft PDF','production-svg':'Production SVG','production-zip':'Production ZIP'}[x]||x));
  const exportTotal=formats.reduce((n,x)=>n+x.value,0);
  const reopened=nval(report?.revisionCauses?.['Reopened after approval']);
  html+='<article class="panel exec-chart-panel exec-span-5">'+chartHeader('Top products','จัดอันดับตามจำนวนงานในช่วง','TOP 5')+ranking(productRows,{limit:5,name:r=>demo?shortDemoName(r.key):r.key})+'<p class="exec-chart-note">งานที่นับเท่ากันจะมีแท่งยาวเท่ากัน · ไม่จัดอันดับตามยอดผลิต</p></article><article class="panel exec-chart-panel exec-span-4">'+chartHeader('Export formats','สัดส่วนเหตุการณ์ส่งออกตามรูปแบบ','EVENTS')+ringChart(formats,exportTotal,'Exports',number(exportTotal))+'</article><article class="panel exec-chart-panel exec-span-3">'+chartHeader('Revision signals','งานที่เปิดใหม่หลังอนุมัติและจำนวนเวอร์ชัน','QUALITY')+'<div class="exec-revision-focus"><small>Reopened after approval</small><strong>'+esc(report?number(reopened):'—')+'</strong><span>เหตุการณ์เปิดงานใหม่</span></div><div class="exec-revision-mini"><span>เวอร์ชันแก้ไขไม่ซ้ำ</span><b>'+esc(report?number(t.revisions):'—')+'</b></div><p class="exec-chart-note">สองตัวเลขมีนิยามต่างกัน · ยังไม่บันทึกเหตุผลการแก้ไขแบบมีโครงสร้าง</p></article></section>';
  const metric=USER_METRICS[userMetric]||USER_METRICS.jobs;
  const metricRows=report?.users||[];
  html+='<section class="panel exec-chart-panel exec-person-panel">'+chartHeader('Team workload comparison','จัดลำดับปริมาณงานตามตัวชี้วัดที่เลือก ไม่ใช่คะแนนประเมินพนักงาน','TOP 5')+'<label class="exec-metric-select">เปรียบเทียบตาม <select name="executive-user-metric" aria-label="เปรียบเทียบผู้ใช้งานตาม">'+Object.entries(USER_METRICS).map(([k,v])=>option(k,userMetric,v.label)).join('')+'</select></label>'+ranking(metricRows,{key:userMetric,limit:5,color:metric.color,label:metric.label,unit:metric.unit})+'<p class="exec-chart-note">จำนวนไม่ได้สะท้อนความซับซ้อนของงาน · เวลาเป็นค่าประมาณ</p></section>';
  html+='<section class="panel exec-report-table"><h2>User Performance</h2>'+table(report?.users||[],['ผู้ใช้งาน','BU','Jobs','AW','Rev.','Exports','QTY','Active time'],r=>[r.name,r.bu,r.jobs,r.artworks,r.revisions,r.exports,number(r.quantity),minutes(r.activeSeconds)])+'</section>';
  html+='<section class="panel exec-report-table"><h2>Detailed Jobs</h2><p>อ้างอิงรายการที่มีเหตุการณ์ในช่วงเวลา · จำนวนชิ้นอาจยังไม่ยืนยัน · แสดงสูงสุด 500 รายการ</p>'+table(report?.details||[],['Job ID','ผู้ดำเนินงาน','BU','แบรนด์ / สินค้า','Revision','QTY','อนุมัติในช่วง','อัปเดต'],r=>[r.jobId,r.user,r.bu,r.brand+' / '+r.product,r.revision,r.quantity==null?'—':number(r.quantity),r.approved?'บันทึกแล้ว':'ไม่พบในช่วง',r.updatedAt])+ '</section>';
  if(!demo&&ready&&data.registered?.length)html+='<details class="panel exec-report-table"><summary>กำหนด BU ของสมาชิก (Admin / Owner)</summary><p>เปลี่ยนเฉพาะป้าย BU สำหรับเหตุการณ์ใหม่ ไม่เปลี่ยนสิทธิ์ และไม่แก้ข้อมูลย้อนหลัง</p><form class="exec-filter" id="executive-bu"><label>สมาชิก<select name="email">'+data.registered.map(u=>option(u.email,'',u.name+' · '+u.email+' · '+(u.bu||'ยังไม่กำหนด'))).join('')+'</select></label><label>BU<input name="bu" maxlength="100" placeholder="ชื่อ BU (เว้นว่างเพื่อล้าง)"></label><button type="submit" class="primary-btn" '+(data.enabled?'':'disabled')+'>บันทึก BU</button></form></details>';
  html+=demo?'<p class="exec-footnote">DEMO ONLY · ไม่ใช่สถิติของพนักงานหรือยอดผลิตจริง · '+(guestMode?'Reset Demo คืนค่าข้อมูลสมมติเริ่มต้นเท่านั้น':'กด Reset Demo เพื่อกลับไปดูฐานข้อมูลจริง')+'</p></main>':'<p class="exec-footnote">เฉพาะข้อมูลที่ Central Hub รับแล้ว ไม่รวม Guest, ข้อมูลในเครื่องก่อนเริ่มเก็บ, งานภายนอก หรือช่วงที่ไม่มี credential · ไม่มีการบันทึกเนื้อหางานและปุ่มที่พิมพ์ · ไม่ใช้ตัวเลขอย่างเดียวประเมินพนักงาน</p></main>';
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
