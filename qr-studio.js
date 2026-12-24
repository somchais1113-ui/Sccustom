import QRCode,{levels} from './vendor/qr-code.js';
export function qrMatrix(text,level='M'){
 if(!text.trim())throw Error('Enter a URL or text.');
 const bytes=new TextEncoder().encode(text);
 if(bytes.length>1200)throw Error('Maximum 1,200 UTF-8 bytes.');
 if(!Object.hasOwn(levels,level))throw Error('Invalid correction level.');
 const qr=new QRCode(-1,levels[level]);
 if(bytes.some(b=>b>127))qr.dataList.push({mode:7,write:buffer=>buffer.put(26,8)}); // ECI UTF-8
 qr.addData(Array.from(bytes,b=>String.fromCharCode(b)).join(''));
 qr.make();
 return qr.modules;
}
const colorOk=c=>/^#[0-9a-f]{6}$/i.test(c);
const luminance=c=>{const v=[1,3,5].map(i=>{const x=parseInt(c.slice(i,i+2),16)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});return .2126*v[0]+.7152*v[1]+.0722*v[2];};
export function qrSvg(matrix,fg='#000000',bg='#ffffff'){
 if(!colorOk(fg)||!colorOk(bg)||(luminance(bg)+.05)/(luminance(fg)+.05)<4.5)throw Error('Choose a dark code on a light background (contrast ≥ 4.5:1).');
 const size=matrix.length+8;
 const path=matrix.map((row,y)=>row.map((dark,x)=>dark?'M'+(x+4)+' '+(y+4)+'h1v1h-1z':'').join('')).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 '+size+' '+size+'" shape-rendering="crispEdges"><rect width="'+size+'" height="'+size+'" fill="'+bg+'"/><path fill="'+fg+'" d="'+path+'"/></svg>';
}
export function downloadBlob(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
export function bindQR(root){
 const $=sel=>root.querySelector(sel);
 let matrix=null,svg='';
 const update=()=>{
  matrix=null;svg='';$('.utility-status').textContent='';$('.qr-preview').innerHTML='';
  root.querySelectorAll('[data-qr-export]').forEach(x=>x.disabled=true);
  try{
   matrix=qrMatrix($('#qr-data').value,$('#qr-level').value);
   svg=qrSvg(matrix,$('#qr-fg').value,$('#qr-bg').value);
   $('.qr-preview').innerHTML=svg;
   $('.utility-status').textContent=matrix.length+' × '+matrix.length+' modules · 4-module quiet zone';
   root.querySelectorAll('[data-qr-export]').forEach(x=>x.disabled=false);
  }catch(e){matrix=null;svg='';$('.utility-status').textContent=e.message;}
 };
 root.querySelectorAll('textarea,select,input').forEach(x=>x.addEventListener('input',update));
 root.querySelectorAll('[data-qr-export]').forEach(b=>b.addEventListener('click',()=>{
   if(!matrix||!svg)return;
   if(b.dataset.qrExport==='svg')return downloadBlob(new Blob([svg],{type:'image/svg+xml'}),'designpro-qr.svg');
   const c=document.createElement('canvas'),n=matrix.length+8,scale=Math.max(1,Math.floor(Number($('#qr-size').value)/n));c.width=c.height=n*scale;
   const ctx=c.getContext('2d');ctx.fillStyle=$('#qr-bg').value;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle=$('#qr-fg').value;
   matrix.forEach((row,y)=>row.forEach((dark,x)=>{if(dark)ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale);}));
   c.toBlob(blob=>{if(blob)downloadBlob(blob,'designpro-qr.png');},'image/png');
 }));
 update();
}
