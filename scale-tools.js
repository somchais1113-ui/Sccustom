// Display-only measurement tools. Never change artwork dimensions or export geometry.
export const CSS_PX_PER_MM=96/25.4;
export const CALIBRATION_MM=50;
export function validLength(value){const n=Number(value);return Number.isFinite(n)&&n>0&&n<=1000?n:0;}
export function calibratePxPerMm(current,measured){
  const length=Number(measured);
  if(!Number.isFinite(length)||length<10||length>150||!Number.isFinite(current)||current<=0)throw Error('ระบุความยาวที่วัดได้ 10–150 mm');
  const next=current*CALIBRATION_MM/length;
  if(next<0.7||next>20)throw Error('ค่าการสอบเทียบอยู่นอกช่วง กรุณาตรวจไม้บรรทัดและ Zoom');
  return next;
}
export function mmToPx(mm,rate=CSS_PX_PER_MM){
  return Math.round(validLength(mm)*rate*1000)/1000;
}
export function displaySignature(w){
  return [w?.devicePixelRatio||1,w?.screen?.width||0,w?.screen?.height||0,w?.visualViewport?.scale||1].join(':');
}
export function rulerTicks(length,major=10){
  const end=validLength(length);if(!end)return [];
  const step=end>200?5:end>50?1:end>20?1:0.5;
  const ticks=[];
  for(let i=0;i<=Math.floor(end/step);i++){const pos=i*step;const labeled=Math.abs(pos/major-Math.round(pos/major))<1e-7;
    ticks.push({pos,major:labeled,medium:!labeled&&Math.abs(pos/(major/2)-Math.round(pos/(major/2)))<1e-7});
  }
  if(ticks[ticks.length-1]?.pos!==end)ticks.push({pos:end,major:true,medium:false});
  else ticks[ticks.length-1].major=true;
  return ticks;
}
