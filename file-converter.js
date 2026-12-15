const plotterUnits=40;
const strokeMm=.1;
const plotPointLimit=250000;
export const RAR_MAX_MB=40;
export const conversionFormats=Object.freeze({
  plt:['svg','pdf','png'], hpgl:['svg','pdf','png'], svg:['png','jpg','webp'],
  png:['jpg','webp'], jpg:['png','webp'], webp:['png','jpg'], rar:['zip'],
});

export function fileFormat(name){
  const ext=String(name).split('.').at(-1).toLowerCase();
  return ext==='jpeg'?'jpg':ext;
}

export function readPlotter(source){
  const input=source.replace(/^\uFEFF/,'').replace(/\x1b%[-+]?\d+[AB]/gi,'').trim();
  const paths=[];
  let current=[0,0],absolute=true,down=false,pen=1,path=null,pointCount=0;
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;

  const plotPoint=([x,y])=>{
    if(!Number.isFinite(x)||!Number.isFinite(y)||Math.max(Math.abs(x),Math.abs(y))>1e7)throw Error('พิกัด PLT เกินช่วงที่รองรับ');
    if(++pointCount>plotPointLimit)throw Error('ไฟล์ PLT มีจุดเวกเตอร์เกินขีดจำกัด');
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  };
  const move=target=>{
    if(down&&pen>0&&(target[0]!==current[0]||target[1]!==current[1])){
      if(!path){
        plotPoint(current);
        path={pen,points:[current]};paths.push(path);
      }
      plotPoint(target);path.points.push(target);
    }
    current=target;
  };
  const arc=(center,sweep)=>{
    const dx=current[0]-center[0],dy=current[1]-center[1],radius=Math.hypot(dx,dy);
    if(!radius||!sweep)return;
    const limit=Math.min(Math.PI/12,2*Math.acos(Math.max(-1,1-.5/radius)));
    const radians=sweep*Math.PI/180,steps=Math.ceil(Math.abs(radians)/limit);
    if(!limit||steps>plotPointLimit||pointCount+steps>plotPointLimit)throw Error('ส่วนโค้ง PLT มีรายละเอียดเกินขีดจำกัด');
    const start=[...current];
    for(let i=1;i<=steps;i++){
      const angle=radians*i/steps,c=Math.cos(angle),s=Math.sin(angle);
      move(i===steps&&sweep%360===0?start:[center[0]+dx*c-dy*s,center[1]+dx*s+dy*c]);
    }
  };

  let offset=0;
  for(const match of input.matchAll(/([a-z]{2})([^a-z;]*)[;]*/gi)){
    if(!/^[;\s]*$/.test(input.slice(offset,match.index)))throw Error('พบส่วนหัวหรือคำสั่ง PLT ที่อ่านไม่ได้');
    offset=match.index+match[0].length;
    const command=match[1].toUpperCase(),params=match[2].trim();
    const numbers=params?params.split(/[\s,]+/).map(Number):[];
    if(numbers.some(n=>!Number.isFinite(n)))throw Error('พารามิเตอร์ PLT ไม่ถูกต้อง: '+command);
    if(command==='IN'||command==='DF'){
      current=[0,0];absolute=true;down=false;pen=1;path=null;
    }else if(command==='SP'){
      if(numbers.length>1||numbers.some(n=>!Number.isInteger(n)||n<0))throw Error('หมายเลขปากกา PLT ไม่ถูกต้อง');
      pen=numbers[0]??0;path=null;
    }else if(['PA','PR','PU','PD'].includes(command)){
      if(numbers.length%2)throw Error('พิกัด PLT ต้องมาเป็นคู่ X/Y');
      if(command==='PA'||command==='PR')absolute=command==='PA';
      if(command==='PU'){down=false;path=null;}
      if(command==='PD')down=true;
      for(let i=0;i<numbers.length;i+=2){
        move([numbers[i]+(absolute?0:current[0]),numbers[i+1]+(absolute?0:current[1])]);
      }
    }else if(command==='AA'||command==='AR'){
      if(numbers.length<3||numbers.length>4)throw Error('ข้อมูลส่วนโค้ง PLT ไม่ครบ');
      const [x,y,sweep]=numbers;
      arc(command==='AA'?[x,y]:[current[0]+x,current[1]+y],sweep);
    }else if(command==='CI'){
      if(numbers.length<1||numbers.length>2||numbers[0]<=0)throw Error('รัศมีวงกลม PLT ไม่ถูกต้อง');
      const center=current,wasDown=down;
      current=[center[0]+numbers[0],center[1]];down=true;path=null;
      arc(center,360);
      current=center;down=wasDown;path=null;
    }else if(['VS','FS','WU','PW'].includes(command)){
      // Device settings are not drawn. The output uses a fixed visible stroke width.
    }else if(command==='PG'&&!numbers.length&&/^[;\s]*$/.test(input.slice(offset))){
      // A final page advance does not add geometry.
    }else if(command==='IP'&&[0,2,4].includes(numbers.length)){
      // P1 and P2 only set the reference points for commands such as SC.
    }else if(['SC','LT','RO','IW'].includes(command)&&(!numbers.length||(command==='RO'&&numbers.length===1&&numbers[0]===0))){
      // Empty parameters restore the default coordinate system or line settings.
    }else{
      throw Error('PLT ใช้คำสั่ง '+command+' ที่ยังไม่รองรับ จึงหยุดแปลงเพื่อรักษารูปทรงและสเกล');
    }
  }
  if(!/^[;\s]*$/.test(input.slice(offset)))throw Error('พบข้อมูลต่อท้าย PLT ที่อ่านไม่ได้');
  if(!paths.length)throw Error('ไม่พบเส้นที่พล็อตในไฟล์ PLT');
  return {paths,minX,minY,maxX,maxY,widthMm:(maxX-minX)/plotterUnits+strokeMm*2,heightMm:(maxY-minY)/plotterUnits+strokeMm*2};
}

const number=n=>String(Number(n.toFixed(6)));
function outputPoints(drawing,path,screen){
  return path.points.map(([x,y])=>[
    (x-drawing.minX)/plotterUnits+strokeMm,
    (screen?drawing.maxY-y:y-drawing.minY)/plotterUnits+strokeMm,
  ]);
}

export function plotterSvg(drawing){
  const w=number(drawing.widthMm),h=number(drawing.heightMm);
  const paths=drawing.paths.map(path=>{
    const points=outputPoints(drawing,path,true).map(point=>point.map(number).join(','));
    return `<polyline data-pen="${path.pen}" points="${points.join(' ')}"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}" fill="none" stroke="#000000" stroke-width="${strokeMm}" stroke-linejoin="round" stroke-linecap="round">${paths}</svg>`;
}

export function plotterPdf(drawing){
  const pt=72/25.4,w=number(drawing.widthMm*pt),h=number(drawing.heightMm*pt);
  const lines=drawing.paths.map(path=>outputPoints(drawing,path,false)
    .map((point,i)=>point.map(p=>number(p*pt)).join(' ')+(i?' l':' m')).join('\n')+'\nS').join('\n');
  const stream=`${number(strokeMm*pt)} w\n1 J\n1 j\n0 G\n${lines}\n`;
  const objects=[
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << >> /Contents 4 0 R >>`,
    `<< /Length ${stream.length} >>\nstream\n${stream}endstream`,
  ];
  let pdf='%PDF-1.4\n';
  const offsets=objects.map((object,i)=>{
    const offset=pdf.length;
    pdf+=`${i+1} 0 obj\n${object}\nendobj\n`;
    return String(offset).padStart(10,'0')+' 00000 n \n';
  });
  return pdf+`xref\n0 5\n0000000000 65535 f \n${offsets.join('')}trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF\n`;
}

const mime={svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webp:'image/webp',pdf:'application/pdf'};
async function rasterize(blob,output,dimensions){
  const url=URL.createObjectURL(blob);
  try{
    const image=new Image();
    image.src=url;
    await image.decode();
    const width=dimensions?Math.max(1,Math.round(dimensions.widthMm*300/25.4)):image.naturalWidth;
    const height=dimensions?Math.max(1,Math.round(dimensions.heightMm*300/25.4)):image.naturalHeight;
    if(!width||!height||width>8192||height>8192||width*height>24e6)throw Error('ภาพใหญ่เกินขีดจำกัดของตัวแปลง กรุณาลดขนาดหรือเลือกเวกเตอร์');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');
    if(!ctx)throw Error('เบราว์เซอร์สร้างภาพไม่ได้');
    if(output==='jpg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);}
    ctx.drawImage(image,0,0,width,height);
    return await new Promise((resolve,reject)=>canvas.toBlob(result=>result?.type===mime[output]
      ?resolve(result):reject(Error('เบราว์เซอร์แปลงเป็นรูปแบบที่เลือกไม่ได้')),mime[output],.94));
  }finally{URL.revokeObjectURL(url);}
}

async function rarToZip(file){
  const data=await file.arrayBuffer();
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./archive-worker.js?v=20261215-packaging01',import.meta.url),{type:'module'});
    const finish=({blob,message})=>{
      clearTimeout(timeout);
      worker.terminate();
      if(blob)resolve(blob);
      else reject(Error(message));
    };
    const timeout=setTimeout(()=>finish({message:'แปลง RAR ใช้เวลานานเกินไป กรุณาลองไฟล์ขนาดเล็กลง'}),60_000);
    worker.onmessage=event=>finish(event.data);
    worker.onerror=()=>finish({message:'เริ่มตัวแปลง RAR ไม่สำเร็จ'});
    worker.postMessage(data,[data]);
  });
}

export async function convertProductionFile(file,output){
  const input=fileFormat(file.name);
  if(!conversionFormats[input]?.includes(output))throw Error('ยังไม่รองรับการแปลงไฟล์คู่นี้');
  const maxMb=input==='rar'?RAR_MAX_MB:20;
  if(file.size>maxMb*1_000_000)throw Error(`ไฟล์เกิน ${maxMb} MB`);
  if(input==='rar')return rarToZip(file);
  if(input==='plt'||input==='hpgl'){
    if(file.size>3_000_000)throw Error('ไฟล์ PLT เกิน 3 MB');
    const drawing=readPlotter(await file.text());
    if(output==='pdf')return new Blob([plotterPdf(drawing)],{type:mime.pdf});
    const svg=new Blob([plotterSvg(drawing)],{type:mime.svg});
    return output==='svg'?svg:rasterize(svg,output,drawing);
  }
  return rasterize(file.slice(0,file.size,mime[input]),output);
}
