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
  if(state.pendingBrand||!state.hasProduct)return say('product','เลือกรุ่นสินค้าของแบรนด์นี้ก่อนนะครับ','Choose a model for this brand first.','attention');
  if(state.stage===1){
    if(!state.customer||!state.representative)return say('order','เช็กชื่อบริษัทและผู้ขอใช้บริการ แล้วเลือกรุ่นกับด้านที่ต้องการพิมพ์นะครับ','Check the customer and representative, then select the model and print side.');
    if(!state.lengthKnown)return say('length','ถ้าทราบความยาวจริงของด้าม กรอกเป็น mm เพื่อให้สเกลตรงกับสินค้าได้เลยครับ','Enter the actual pen length in mm if known so the scale matches.');
    return say('order-next','ข้อมูลหลักพร้อมแล้วครับ ไปจัดวาง Logo / Text กันต่อเลย!','The main details are set. Let’s place the logo or text!','ready');
  }
  if(state.stage===3){
    if(state.uploading)return say('uploading','กำลังอ่านไฟล์โลโก้ให้นะครับ…','Reading your logo file…');
    if(has('artwork','block'))return say('artwork','ใส่ Logo หรือ Text จริงก่อนครับ แล้วลากไปยังตำแหน่งที่ต้องการบนด้าม','Add your own logo or text, then drag it to the desired position.','attention');
    if(has('artwork','warn'))return say('partial','โหมด Logo + Text ยังมีองค์ประกอบไม่ครบ ลองตรวจดูนะครับ','Logo + Text has a missing element. Please check.','attention');
    if(state.edgeRisk)return say('edge','ขนาด Artwork อาจเกินกรอบอ้างอิงครับ ลองเช็กตำแหน่งและ Quality Check ดูอีกที','The artwork may exceed the reference area. Check placement and Quality Check.','attention');
    if(state.smallArtwork)return say('small','Artwork ค่อนข้างเล็กครับ ลองตรวจ 1:1 ว่ายังอ่านง่ายอยู่ไหม','The artwork is small. Check legibility at 1:1.','attention');
    return say('placement','ลองเช็กตำแหน่ง ขนาดจริง และด้านพิมพ์ใน Preview แล้วไปเลือกสีด้ามต่อครับ','Check placement, actual size and print side in Preview, then choose pen colours.');
  }
  if(state.stage===2){
    if(!state.selectedColours)return say('colours','เลือกสีด้ามสำหรับงานนี้อย่างน้อย 1 สีครับ','Select at least one pen colour for this job.','attention');
    if(state.inkReview)return say('inks','เลือกสีด้ามแล้วครับ ลองเช็กจำนวนและรหัสสีหมึกให้ตรงกับ Artwork ด้วยนะ','Pen colours are selected. Check that ink colours and count match the artwork.','attention');
    return say('colours-next',`เลือกไว้ ${state.selectedColours} สีแล้วครับ ตรวจรหัสสินค้าและสีหมึกก่อนเข้า Preview`,`${state.selectedColours} pen colour(s) selected. Check product codes and inks before Preview.`,'ready');
  }
  if(state.stage===4){
    if(has('artwork','block'))return say('review-artwork','ยังไม่มี Artwork จริงครับ กลับไปใส่ Logo หรือ Text ก่อนส่งออกนะ','No actual artwork yet. Add a logo or text before exporting.','attention');
    if(has('variants','block'))return say('review-colours','ยังไม่ได้เลือกสีด้ามครับ กลับไปเลือกสีที่ต้องการก่อนนะ','No pen colours selected yet. Choose the required colours first.','attention');
    if(has('artwork','warn'))return say('review-partial','Artwork บางองค์ประกอบยังไม่ครบครับ เช็กก่อนส่งไฟล์นะ','Some artwork elements are missing. Check before exporting.','attention');
    if(!state.customer)return say('review-customer','ยังไม่มีชื่อลูกค้าบนเอกสารครับ อย่าลืมเช็กก่อน Export นะ','The customer name is missing. Check it before exporting.','attention');
    if(has('vector'))return say('review-vector','เช็กไฟล์ Vector / Raster และ Outline ในไฟล์ผลิตก่อนส่งนะครับ','Check vector, raster and outlines in the production file before sending.');
    if(has('inks'))return say('review-inks','ลองทบทวนจำนวนและรหัสสีหมึกใน Artwork ก่อนส่งออกครับ','Review ink count and ink codes before exporting.');
    if(state.saveFailed)return say('save-failed','บันทึกในเครื่องไม่สำเร็จครับ สำรอง Project JSON ไว้ก่อนนะ','Local save failed. Back up the Project JSON first.','attention');
    return say('review-next','เปิด Preview ตรวจรุ่น สี ขนาด และตำแหน่ง แล้วเลือก Export ที่ต้องการได้เลยครับ 🫡','Review model, colours, size and placement in Preview, then choose the export. 🫡','ready');
  }
  return say('general','พร้อมช่วยดูขั้นตอนงานครับ 🫡','Ready to guide you through the job. 🫡');
}

export function conversionGuidance({total=0,ready=0,errors=0,busy=false,checked=false,rejected=false}={},lang='th'){
  const say=(stage,key,th,en,tone)=>({...tip(key,th,en,lang,tone),stage});
  if(busy)return say(3,'converting','กำลังแปลงไฟล์ให้อยู่ครับ รอแป๊บนึงนะ…','Converting your files. Hang tight…');
  if(!total)return rejected?say(1,'rejected','ไฟล์ยังไม่รองรับครับ ลองเลือก PLT, SVG, ภาพ หรือ RAR ที่รองรับนะ','That file is unsupported. Choose a supported PLT, SVG, image or RAR.','attention'):say(1,'upload','ลากไฟล์มาวางหรือเลือกจากเครื่องได้เลยครับ ผมจะช่วยแนะนำทีละขั้น!','Drop files here or select them from your device. I’ll guide you through the steps!');
  if(ready===total)return say(4,'download',`แปลงสำเร็จ ${ready} ไฟล์แล้วครับ กดดาวน์โหลดที่รายการด้านล่างได้เลย! 🥳`,`${ready} file(s) converted. Download them from the list below! 🥳`,'ready');
  if(errors)return say(3,'conversion-error',`มี ${errors} ไฟล์ที่แปลงไม่สำเร็จครับ ดูข้อความที่รายการไฟล์ แล้วลองใหม่ได้เลย`,`${errors} file(s) failed. Check their messages and retry.`,'attention');
  if(!checked)return say(2,'format','ระบบเลือกสกุลไฟล์ที่รองรับให้แล้วครับ ตรวจหรือเปลี่ยนปลายทางตามต้องการนะ','A supported output is selected automatically. Check or change the format.');
  return say(3,'convert','พร้อมแล้วครับ กดแปลงไฟล์ได้เลย!','Ready! Click Convert to proceed.','ready');
}

// Shared markup for the mascot on both screens; SVG alpha handling is the
// same as in the previous assistant, with a different ID per screen.
export function mascotMarkup(id='chang-bird-alpha'){
  return `<span class="ai-mascot" aria-hidden="true"><span class="ai-mascot-sprite"></span></span><svg class="ai-mascot-alpha-defs" aria-hidden="true" width="0" height="0" focusable="false"><defs><filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncA type="linear" slope="1.2" intercept="-0.2"/></feComponentTransfer></filter></defs></svg>`;
}
