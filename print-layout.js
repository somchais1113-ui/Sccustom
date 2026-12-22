import {penPlacement,hasFreePlacement} from './pen-area.js';
import {PRINT_PROFILES} from './config/print-profiles.js';

const sides=['left','right','top','bottom'];
const finite=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
export const roundMm=n=>Math.round(n*1e6)/1e6;
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(n,lo));
const dims=product=>({width:finite(product.printWidthMm),height:finite(product.printHeightMm)});
export function profilesFor(product,profiles=PRINT_PROFILES){
  return profiles.filter(p=>p.productId===product.id&&p.method===product.printProcess);
}
function fallback(product){
  const {width,height}=dims(product);
  return {locationId:'barrel',locationLabel:'ตัวด้าม',revision:'',verified:false,
    marginsMm:{left:Math.min(width*.1,.5),right:Math.min(width*.1,.5),top:Math.min(height*.1,.25),bottom:Math.min(height*.1,.25)},minGapMm:Math.min(width*.1,.3)};
}
export function getPrintFrame(product,locationId,profiles=PRINT_PROFILES){
  const base=dims(product);
  const list=profilesFor(product,profiles);
  const matches=list.filter(p=>p.locationId===(locationId||'barrel'));
  const match=matches.length===1?matches[0]:null;
  const m=match?.marginsMm;
  const area=match?.areaMm??base;
  const {width,height}=area;
  const valid=Boolean(match && Number.isFinite(width)&&Number.isFinite(height)&&sides.every(k=>Number.isFinite(m?.[k])&&m[k]>=0)
    && m.left+m.right<width && m.top+m.bottom<height
    && Number.isFinite(match.minGapMm)&&match.minGapMm>=0
    && match.minGapMm<(width-m.left-m.right)*.85);
  const p=valid?match:locationId==='barrel-standard'?{...fallback(product),locationId:'barrel-standard',locationLabel:'ด้านข้างฝั่งโลโก้เดิม'}:fallback(product);
  const {left,right,top,bottom}=p.marginsMm;
  const outer=valid?area:base;
  return {x:left,y:top,width:roundMm(outer.width-left-right),height:roundMm(outer.height-top-bottom),
    outerWidth:outer.width,outerHeight:outer.height,
    margins:p.marginsMm,locationId:p.locationId,locationLabel:p.locationLabel,
    version:p.revision,minGap:p.minGapMm,verified:valid&&p.verified===true&&Boolean(p.revision),
    invalid:matches.length>0&&!valid};
}
export function artworkMode(job){
  return job.logo?.sourceType==='text'?(job.layoutMode==='both'?'both':'text'):'logo';
}
export function textRows(spec){
  return String(spec?.text??'').replace(/\r\n?/g,'\n').split('\n').slice(0,3);
}
export function textLineCount(spec){
  const count=Number(spec?.lineCount);
  return [1,2,3].includes(count)?count:textRows(spec).length;
}
export function fontLineSize(value){
  return clamp(Math.round(Number(value)||100),25,200);
}
export function printableRows(spec){
  const rows=textRows(spec).slice(0,textLineCount(spec));
  const first=rows.findIndex(row=>row.trim());
  if(first===-1)return [];
  while(!rows.at(-1).trim())rows.pop();
  return rows.slice(first).map((text,i)=>({text,index:first+i,size:fontLineSize(spec?.lineSizes?.[first+i])}));
}
export function printableText(spec){
  const rows=printableRows(spec);
  return rows.length?rows.map(row=>row.text).join('\n'):textLineCount(spec)===1?textRows(spec)[0]:'';
}
export function sizeTextRows(rows,gap){
  const baseWidth=Math.max(...rows.map(row=>row.width));
  const baseHeight=Math.max(...rows.map(row=>row.height));
  const width=Math.max(...rows.map(row=>row.width*row.scale));
  let y=0;
  const placed=rows.map(row=>{
    const widthScaled=row.width*row.scale,height=row.height*row.scale;
    const result={...row,x:(width-widthScaled)/2,y:y+(baseHeight*row.scale-height)/2,height};
    y+=baseHeight*row.scale+gap;
    return result;
  });
  const height=y-gap;
  return {width,height,rows:placed,widthScale:width/baseWidth,heightScale:height/(baseHeight*rows.length+gap*(rows.length-1))};
}
export function artworkParts(job){
  const mode=artworkMode(job);
  if(mode==='both')return [
    ...(job.savedLogo&&job.savedLogo.sourceType!=='demo'&&job.savedLogo.sourceType!=='text'?[{kind:'logo',asset:job.savedLogo}]:[]),
    ...(printableText(job.textArtwork).trim()?[{kind:'text',asset:job.logo}]:[]),
  ];
  if(mode==='text'&&!printableText(job.textArtwork).trim()&&!job.logo?.vector)return [];
  return job.logo?[{kind:mode,asset:job.logo}]:[];
}
export function validPrintArea(area,product){
  const w=Number(area?.width),h=Number(area?.height);
  return Number.isFinite(w)&&Number.isFinite(h)&&w>=1&&h>=1&&w<=Math.min(500,Number(product.lengthMm)||500)&&h<=50;
}
export function penOverlayFrame(frame,lengthMm,job){
  const len=Number(lengthMm)||140;
  const placement=penPlacement(job);
  return {widthPct:100*frame.outerWidth/len,aspect:frame.outerWidth/frame.outerHeight,xMm:placement.x,yMm:placement.y,shiftXPct:100*placement.x/frame.outerWidth,shiftYPct:100*placement.y/frame.outerHeight};
}
export function layoutFor(job,product,profiles=PRINT_PROFILES){
  const manual=validPrintArea(job.printAreaOverride,product);
  const reference=manual?{...product,printWidthMm:Number(job.printAreaOverride.width),printHeightMm:Number(job.printAreaOverride.height)}:product;
  const safe=getPrintFrame(reference,job.printSide==='standard'?'barrel-standard':job.printLocationId,manual?[]:profiles);
  if(hasFreePlacement(job))safe.verified=false;
  const mode=artworkMode(job);
  let parts=artworkParts(job);
  if(mode==='both'&&job.textSide==='left')parts=[...parts].reverse();
  const maxGap=roundMm(safe.width*.85);
  const minGap=Math.min(safe.minGap,maxGap);
  const gap=parts.length>1?roundMm(clamp(finite(job.gapMm,Math.max(.8,minGap)),minGap,maxGap)):0;
  const fit=clamp(finite(job.fit,94),10,100)/100;
  const relative=parts.map(p=>mode==='both'&&p.kind==='text'?clamp(finite(job.textHeightPct,75),30,150)/100:1);
  const dimensions=parts.map((part,i)=>{
    const widthScale=part.kind==='text'?clamp(finite(part.asset.widthScale,1),.25,2):1;
    const heightScale=part.kind==='text'?clamp(finite(part.asset.heightScale,1),.25,2):1;
    const height=relative[i],aspect=clamp(finite(part.asset.aspect,4)||4,.001,1000);
    const width=aspect*height*heightScale/widthScale;
    return {width,height,scaledWidth:width*widthScale,scaledHeight:height*heightScale};
  });
  const totalWidth=dimensions.reduce((total,part)=>total+part.scaledWidth,0);
  const baseWidth=dimensions.reduce((total,part)=>total+part.width,0);
  const maxHeight=Math.max(1e-6,...dimensions.map(part=>part.scaledHeight));
  const baseHeight=Math.max(1e-6,...relative);
  const scale=parts.length?Math.max(0,Math.min(
    Math.min(safe.height/baseHeight,(safe.width-gap)/baseWidth)*fit,
    safe.height/maxHeight,(safe.width-gap)/totalWidth
  )):0;
  const h=maxHeight*scale,w=parts.length?totalWidth*scale+gap:0;
  const roomX=Math.max(0,(safe.width-w)/2),roomY=Math.max(0,(safe.height-h)/2);
  const offsetX=clamp(finite(job.offsetX),-roomX,roomX),offsetY=clamp(finite(job.offsetY),-roomY,roomY);
  const x=safe.x+roomX+offsetX,y=safe.y+roomY+offsetY;
  let nextX=x;
  parts=parts.map((part,i)=>{
    const width=scale*dimensions[i].scaledWidth;
    const height=scale*dimensions[i].scaledHeight;
    const rect={...part,x:roundMm(nextX),y:roundMm(y+(h-height)/2),width:roundMm(width),height:roundMm(height)};
    nextX+=width+gap;
    return rect;
  });
  return {mode,safe,freePlacement:hasFreePlacement(job),gap,minGap,maxGap,x:roundMm(x),y:roundMm(y),width:roundMm(w),height:roundMm(h),offsetX:roundMm(offsetX),offsetY:roundMm(offsetY),parts};
}
export function layoutFingerprint(job,product,profiles=PRINT_PROFILES){
  const p=layoutFor(job,product,profiles);
  return JSON.stringify([product.id,product.printProcess,product.printWidthMm,product.printHeightMm,
    ...(hasFreePlacement(job)?[penPlacement(job)]:[]),p.safe.locationId,p.safe.outerWidth,p.safe.outerHeight,p.safe.version,p.safe.verified,p.safe.margins,p.minGap,p.gap,
    p.parts.map(({kind,x,y,width,height})=>[kind,x,y,width,height]),...(job.inkAssignments&&Object.keys(job.inkAssignments).length?[Object.entries(job.inkAssignments).sort(([a],[b])=>a.localeCompare(b))]:[]),...(job.rasterLogoMode&&job.rasterLogoMode!=='original'?[job.rasterLogoMode]:[])]);
}
export function artInkCount(job){
  return Math.max(0,...artworkParts(job).map(p=>p.kind==='text'?1:(p.asset.palette||[]).length));
}

