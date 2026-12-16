// UI-only speech, not an AI service or a network request.
export const CHANG_BIRD_NAME='Chang•Bird (ช่างเบิร์ด)';
export const CHANG_BIRD_GREETINGS=Object.freeze([
  'สวัสดีครับ มาทำงานสกรีนกันเถอะ',
  'มีอะไรให้ผมช่วยไหม 🫡',
  'เฮงๆ รวยๆ นะคับ',
  'ยอดปังๆ 🥳'
]);

// Uniform selection among the other greetings; no consecutive repeats.
export function nextChangBirdGreeting(previous=-1,random=Math.random()){
  const choices=CHANG_BIRD_GREETINGS.map((_,i)=>i).filter(i=>i!==previous);
  const value=Number.isFinite(random)?Math.min(Math.max(random,0),1-Number.EPSILON):0;
  return choices[Math.floor(value*choices.length)];
}

// Read-only workflow guidance. Stage IDs intentionally follow the editor's
// existing 1 → 3 → 2 → 4 sequence, not the displayed step numbers.
const tip=(key,th,en,lang,tone='info')=>({key,text:lang==='th'?th:en,tone});
export function artworkGuidance(state={},lang='th'){
  const say=(key,th,en,tone)=>tip(key,th,en,lang,tone);
  const issues=state.issues||[];
  const has=(code,level)=>issues.some(i=>i.code===code&&(!level||i.level===level));
  if(state.pendingBrand||!state.hasProduct)return say('product','เลือกรุ่นสินค้าก่อนนะครับ','Choose a product model.','attention');
  if(state.stage===1){
    if(!state.customer||!state.representative)return say('order','เช็กชื่อลูกค้า รุ่น และด้านพิมพ์ครับ','Check customer, rep, model and print side.');
    if(!state.lengthKnown)return say('length','ระบุความยาวด้ามจริง (mm) ถ้าทราบครับ','Enter actual pen length (mm) if known.');
    return say('order-next','พร้อมแล้ว ไปวาง Logo / Text กันครับ!','Ready! Let’s place the logo or text.','ready');
  }
  if(state.stage===3){
    if(state.uploading)return say('uploading','กำลังอ่านไฟล์โลโก้ให้นะครับ…','Reading your logo file…');
    if(has('artwork','block'))return say('artwork','เพิ่ม Logo หรือ Text ก่อนนะครับ','Add your logo or text first.','attention');
    if(has('artwork','warn'))return say('partial','เช็ก Logo + Text ให้ครบครับ','Check the missing logo or text.','attention');
    if(state.edgeRisk)return say('edge','Artwork อาจเกินกรอบ เช็กอีกทีครับ','Artwork may exceed the area. Check placement.','attention');
    if(state.smallArtwork)return say('small','Artwork เล็ก ลองดูขนาด 1:1 ครับ','Artwork is small. Check at 1:1.','attention');
    return say('placement','เช็กขนาด ตำแหน่ง และด้านพิมพ์ครับ','Check size, placement and print side.');
  }
  if(state.stage===2){
    if(!state.selectedColours)return say('colours','เลือกสีด้ามอย่างน้อย 1 สีครับ','Choose at least one pen colour.','attention');
    if(state.inkReview)return say('inks','เช็กจำนวนและรหัสสีหมึกครับ','Check ink colours and count.','attention');
    return say('colours-next',`เลือก ${state.selectedColours} สีแล้ว เช็กรหัสและหมึกครับ`,`${state.selectedColours} pen colour(s). Check codes and inks.`,'ready');
  }
  if(state.stage===4){
    if(has('artwork','block'))return say('review-artwork','ยังไม่มี Artwork เพิ่มก่อน Export ครับ','Add artwork before exporting.','attention');
    if(has('variants','block'))return say('review-colours','อย่าลืมเลือกสีด้ามครับ','Select pen colours first.','attention');
    if(has('artwork','warn'))return say('review-partial','เช็ก Artwork ให้ครบก่อนส่งครับ','Check missing artwork before exporting.','attention');
    if(!state.customer)return say('review-customer','อย่าลืมชื่อลูกค้าก่อน Export ครับ','Add the customer name before export.','attention');
    if(has('vector'))return say('review-vector','เช็ก Vector / Raster และ Outline ครับ','Check vector, raster and outlines.');
    if(has('inks'))return say('review-inks','ทบทวนสีหมึกก่อนส่งครับ','Review inks before exporting.');
    if(state.saveFailed)return say('save-failed','บันทึกไม่ได้ สำรอง Project JSON ครับ','Save failed. Back up Project JSON.','attention');
    return say('review-next','ตรวจ Preview แล้ว Export ได้เลยครับ 🫡','Review the Preview, then export. 🫡','ready');
  }
  return say('general','พร้อมช่วยครับ 🫡','Ready to help! 🫡');
}

export function conversionGuidance({total=0,ready=0,errors=0,busy=false,checked=false,rejected=false}={},lang='th'){
  const say=(stage,key,th,en,tone)=>({...tip(key,th,en,lang,tone),stage});
  if(busy)return say(3,'converting','กำลังแปลงไฟล์ครับ รอสักครู่…','Converting files…');
  if(!total)return rejected?say(1,'rejected','ไฟล์ไม่รองรับ ลองเลือกไฟล์ใหม่ครับ','Unsupported file. Choose another.','attention'):say(1,'upload','ลากไฟล์มาวางได้เลยครับ!','Drop or choose your files!');
  if(ready===total)return say(4,'download',`แปลงสำเร็จ ${ready} ไฟล์ ดาวน์โหลดได้เลย! 🥳`,`${ready} file(s) converted. Download now! 🥳`,'ready');
  if(errors)return say(3,'conversion-error',`${errors} ไฟล์แปลงไม่สำเร็จ ลองใหม่ครับ`,`${errors} file(s) failed. Check and retry.`,'attention');
  if(!checked)return say(2,'format','ตรวจสกุลไฟล์ปลายทางก่อนครับ','Check the output format.');
  return say(3,'convert','พร้อมแล้ว กดแปลงได้เลย!','Ready! Click Convert.','ready');
}

// Shared markup for the mascot on both screens; SVG alpha handling is the
// same as in the previous assistant, with a different ID per screen.
export function mascotMarkup(id='chang-bird-alpha'){
  return `<span class="ai-mascot" aria-hidden="true"><span class="ai-mascot-sprite"></span></span><svg class="ai-mascot-alpha-defs" aria-hidden="true" width="0" height="0" focusable="false"><defs><filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncA type="linear" slope="1.2" intercept="-0.2"/></feComponentTransfer></filter></defs></svg>`;
}
