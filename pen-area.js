// Image-based reference only: pixels cannot certify a screen-printable surface.
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const round=v=>Math.round(v*100)/100;
export function penPlacement(job){
  const x=Number(job?.penPlacement?.x),y=Number(job?.penPlacement?.y);
  return {x:Number.isFinite(x)?clamp(x,-500,500):0,y:Number.isFinite(y)?clamp(y,-500,500):0};
}
export function hasFreePlacement(job){const {x,y}=penPlacement(job);return Math.abs(x)>.0001||Math.abs(y)>.0001;}
export function containedPhoto(width,height,naturalWidth,naturalHeight){
  if(!width||!height||!naturalWidth||!naturalHeight)return null;
  const s=Math.min(width/naturalWidth,height/naturalHeight),w=naturalWidth*s,h=naturalHeight*s;
  return {x:(width-w)/2,y:(height-h)/2,width:w,height:h};
}
// Keep source pixels intact (including the sticker-removal layer). Only the
// horizontal visible pen extent defines 0..lengthMm; preserve the photo Y axis.
export function photoFrame(value,width=970,height=151){
  const f=value||{},w=Number(f.width),h=Number(f.height),l=Number(f.left),r=Number(f.right);
  return [w,h,l,r].every(Number.isFinite)&&w>0&&h>0&&l>=0&&r>l&&r<=w?{width:w,height:h,left:l,right:r}:{width,height,left:0,right:width};
}
export function photoCrop(value,width=970,height=151){
  const f=photoFrame(value,width,height),left=f.left/f.width*width,visible=(f.right-f.left)/f.width*width;
  return {x:left,y:0,width:visible,height,aspect:visible/height};
}
export function photoStyle(value){
  const f=photoFrame(value),w=f.right-f.left;
  return {aspect:w/f.height,widthPct:100*f.width/w,leftPct:-100*f.left/w};
}
export function imagePhotoFrame(image){
  try{return photoFrame(JSON.parse(image?.dataset?.photoFrame||'null'),image?.naturalWidth||970,image?.naturalHeight||151);}
  catch{return photoFrame(null,image?.naturalWidth||970,image?.naturalHeight||151);}
}
export function dragPenPlacement(start,dx,dy,photoWidth,photoHeight,length){
  const scale=length/photoWidth;
  return {x:round(clamp(start.x+dx*scale,-length/2,length/2)),y:round(clamp(start.y+dy*scale,-photoHeight*scale/2,photoHeight*scale/2))};
}
export function artworkCentre(layout,job){
  const p=penPlacement(job);
  return {x:p.x+layout.x+layout.width/2-layout.safe.outerWidth/2,y:p.y+layout.y+layout.height/2-layout.safe.outerHeight/2};
}
export function measurePhotoMask(mask,width,height,length,centre,flipped=false,frame=null){
  if(!mask||width<2||height<2||!(length>0))return null;
  const crop=photoCrop(frame,width,height),px=crop.width/length,ix=Math.round(crop.x+crop.width/2+centre.x*px),iy=Math.round(height/2+(flipped?-centre.y:centre.y)*px);
  if(ix<Math.floor(crop.x)||ix>=Math.ceil(crop.x+crop.width)||iy<0||iy>=height)return null;
  const span=x=>{
    let top=height,bottom=-1;for(let y=0;y<height;y++)if(mask[y*width+x]){top=Math.min(top,y);bottom=y;}
    return [top,bottom];
  };
  const [a,b]=span(ix);
  if(iy<a||iy>b||b-a<2)return null;
  // Estimate a centered rectangle contained in the silhouette envelope, not its material or curvature.
  const halfH=Math.max(1,Math.floor(Math.min(iy-a,b-iy)*.8));
  const fits=x=>{const [top,bottom]=span(x);return top<=iy-halfH&&bottom>=iy+halfH;};
  let l=ix,r=ix;
  while(l>Math.floor(crop.x)&&fits(l-1))l--;
  while(r<Math.ceil(crop.x+crop.width)-1&&fits(r+1))r++;
  const halfW=Math.min(ix-l,r-ix);
  if(halfW<1||halfH<1)return null;
  return {width:round(2*halfW/px),height:round(2*halfH/px),source:'photo-silhouette'};
}
const masks=new WeakMap();
function imageMask(image){
  if(!image?.complete||!image.naturalWidth||!image.naturalHeight)return null;
  const src=image.currentSrc||image.src,existing=masks.get(image);
  if(existing?.src===src)return existing;
  try{
    const width=Math.min(512,image.naturalWidth),height=Math.max(2,Math.round(image.naturalHeight*width/image.naturalWidth));
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return null;
    ctx.drawImage(image,0,0,width,height);const rgba=ctx.getImageData(0,0,width,height).data;
    let transparent=0;for(let i=3;i<rgba.length;i+=4)if(rgba[i]<30)transparent++;
    const alpha=transparent>width*height*.035;
    const corners=[0,width-1,width*(height-1),width*height-1].map(i=>[rgba[i*4],rgba[i*4+1],rgba[i*4+2]]);
    const bg=[0,1,2].map(c=>corners.map(p=>p[c]).sort((a,b)=>a-b)[1]);
    const mask=new Uint8Array(width*height);let area=0;
    for(let i=0;i<mask.length;i++){
      const j=i*4,d=Math.max(...[0,1,2].map(c=>Math.abs(rgba[j+c]-bg[c])));
      mask[i]=rgba[j+3]>30&&(alpha||d>23)?1:0;area+=mask[i];
    }
    // A solid rectangular image/background is not a meaningful silhouette.
    const value={src,width,height,mask:area>mask.length*.03&&area<mask.length*.94?mask:null};
    masks.set(image,value);return value;
  }catch{return null;}
}
export function detectPhotoArea(image,length,centre,flipped=false,frame=null){
  const data=imageMask(image);return data?.mask?measurePhotoMask(data.mask,data.width,data.height,length,centre,flipped,frame||imagePhotoFrame(image)):null;
}
