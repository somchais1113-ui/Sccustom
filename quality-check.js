import {photoCrop,imagePhotoFrame} from './pen-area.js';
// Visual QA is advisory only. It never substitutes for production approval or a measured print profile.
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const row=(name,state,detail)=>({name,state,detail});
const luminance=hex=>{
  if(!/^#[\da-f]{6}$/i.test(hex||''))return null;
  return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
};
export function contrastRatio(fg,bg){
  const a=luminance(fg),b=luminance(bg);
  return a===null||b===null?null:(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}
export function qualityScore(checks){
  const tested=checks.filter(c=>c.state!=='unknown');
  return tested.length?Math.round(tested.reduce((s,c)=>s+(c.state==='pass'?1:c.state==='warn'?.5:0),0)*100/tested.length):null;
}
export function penQuality(layout,{inkColors=[],background=null,engraving=false,photoArea=null}={}){
  const f=layout.safe,parts=layout.parts.filter(p=>p.asset.sourceType!=='demo'),complete=parts.length===(layout.mode==='both'?2:1)&&parts.every(p=>p.width>0&&p.height>0);
  const clear=complete?Math.min(...parts.flatMap(p=>[p.x-f.x,p.y-f.y,f.x+f.width-p.x-p.width,f.y+f.height-p.y-p.height])):null;
  const small=complete&&parts.some(p=>p.height<2);
  const contrasts=engraving?[]:inkColors.map(c=>contrastRatio(c,background)).filter(r=>r!==null);
  const contrast=contrasts.length?Math.min(...contrasts):null;
  return [
    row('Artwork',complete?'pass':'fail',complete?'องค์ประกอบครบ':'ยังไม่มี Artwork จริงหรือองค์ประกอบไม่ครบ'),
    row('Safe Zone',!complete||layout.freePlacement?'unknown':clear>=-0.00001?'pass':'fail',!complete?'รอ Artwork':layout.freePlacement?'ย้ายบนด้ามอิสระ · ยังไม่ได้ยืนยันกรอบผลิต':clear>=0?'อยู่ในกรอบปลอดภัย':'ตรวจขอบ Artwork'),
    row('Edge QA',layout.freePlacement?(photoArea?(layout.width<=photoArea.width&&layout.height<=photoArea.height?'pass':'warn'):'unknown'):clear===null?'unknown':clear>=.2?'pass':clear>=-.00001?'warn':'fail',layout.freePlacement?(photoArea?'เทียบกรอบเงาภาพโดยประมาณ ไม่ใช่พื้นที่พิมพ์จริง':'ตรวจขอบบนภาพด้วยตา'):clear===null?'รอ Artwork':`ระยะถึงเส้น Safe Zone ต่ำสุด ${Math.max(0,clear).toFixed(2)} mm · เกณฑ์เตือนทดลอง 0.2 mm`),
    row('ความอ่านง่าย',!complete?'unknown':small?'warn':'pass',!complete?'รอ Artwork':small?'องค์ประกอบสูงต่ำกว่า 2 mm · ตรวจตัวอย่างจริง':'ความสูงองค์ประกอบ ≥ 2 mm · ยังต้องตรวจรายละเอียดเส้น'),
    row('Contrast',contrast===null?'unknown':contrast>=3?'pass':contrast>=1.8?'warn':'fail',contrast===null?'ยังไม่ประเมินจากภาพ / Engraving':`ประมาณ ${contrast.toFixed(1)}:1 จากสีหมึกและพิกเซลบริเวณ Artwork · ตรวจวัสดุจริง`),
    row('ไฟล์ผลิต',!complete?'unknown':parts.every(p=>p.asset.vector)?'pass':'warn',!complete?'รอ Artwork':parts.every(p=>p.asset.vector)?'เป็นเวกเตอร์':'ตรวจไฟล์ Raster / Outline ก่อนผลิต'),
  ];
}
export function qualityPanel(checks,{scope='pen',actions=true,open=false}={}){
  return `<details class="quality-check" data-quality-scope="${scope}" ${open?'open':''}><summary><span>Quality Check</span><small data-quality-coverage>${checks.filter(c=>c.state!=='unknown').length}/${checks.length} ข้อ</small><output data-quality-score data-tone="${qualityScore(checks)===null?'unknown':qualityScore(checks)>=85?'pass':qualityScore(checks)>=60?'warn':'fail'}">${qualityScore(checks)===null?'—':qualityScore(checks)+'/100'}</output></summary><div class="quality-check-body"><div class="quality-check-results" data-quality-results>${qualityResults(checks)}</div>
    ${actions?`<div class="quality-actions"><label><input type="checkbox" data-quality-guide> Safe Zone / Edge QA</label><label><input type="checkbox" data-quality-squint> Squint</label></div><button type="button" class="outline-btn" ${scope==='pen'?'data-action="quality-center"':'data-sleeve-quality-center'}>จัดกึ่งกลางให้พอดีกรอบ</button>`:''}
    <p>คะแนนเบื้องต้น · ตรวจชิ้นงานจริงอีกครั้ง<br>เส้นตรวจและ Squint เป็น Preview เท่านั้น ไม่ติดไฟล์ส่งออก</p></div></details>`;
}
export function qualityResults(checks){
  return checks.map(c=>`<div class="quality-row" data-state="${c.state}"><span class="quality-state">${{pass:'✓',warn:'!',fail:'×',unknown:'–'}[c.state]}</span><div><b>${esc(c.name)}</b><small>${esc(c.detail)}</small></div></div>`).join('');
}
export function updateQualityPanel(panel,checks){
  if(!panel)return;
  const score=qualityScore(checks),output=panel.querySelector('[data-quality-score]'),items=panel.querySelector('[data-quality-results]');
  const coverage=panel.querySelector('[data-quality-coverage]');if(coverage)coverage.textContent=checks.filter(c=>c.state!=='unknown').length+'/'+checks.length+' ข้อ';
  if(output){output.textContent=score===null?'—':score+'/100';output.dataset.tone=score===null?'unknown':score>=85?'pass':score>=60?'warn':'fail';}
  if(items){const html=qualityResults(checks);if(items.innerHTML!==html)items.innerHTML=html;}
}
// Approximate average silhouette colour at the centre of the selected photo.
// No analysis of actual physical material, gloss, opacity or stroke width.
export function sampleBarrel(image,frameWidthPct=20,centre=null,length=140,flipped=false){
  if(!image?.complete||!image.naturalWidth||typeof document==='undefined')return null;
  try{
    const canvas=document.createElement('canvas');canvas.width=16;canvas.height=8;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return null;
    const crop=photoCrop(imagePhotoFrame(image),image.naturalWidth,image.naturalHeight),sw=crop.width*Math.min(.72,Math.max(.03,frameWidthPct/100)),sh=image.naturalHeight*.20;
    const scale=crop.width/length,x=crop.x+(crop.width-sw)/2+(centre?.x||0)*scale,y=(image.naturalHeight-sh)/2+(centre?.y||0)*scale*(flipped?-1:1);
    if(x<0||y<0||x+sw>image.naturalWidth||y+sh>image.naturalHeight)return null;
    ctx.drawImage(image,x,y,sw,sh,0,0,16,8);
    const data=ctx.getImageData(0,0,16,8).data,channels=[[],[],[]];
    for(let i=0;i<data.length;i+=4)if(data[i+3]>160)for(let c=0;c<3;c++)channels[c].push(data[i+c]);
    if(channels[0].length<20)return null;
    return '#'+channels.map(a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)].toString(16).padStart(2,'0')).join('');
  }catch{return null;}
}
