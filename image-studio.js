// Non-AI, connected color-key removal; preserves enclosed foreground pixels.
export function removeConnected(data,w,h,seedX,seedY,tolerance){
 const n=w*h,seen=new Uint8Array(n),queue=new Int32Array(n);
 const start=seedY*w+seedX,base=start*4,[r,g,b]=data.slice(base,base+3);
 let head=0,tail=0;
 function add(p){if(seen[p])return;seen[p]=1;let i=p*4;if(data[i+3]===0||Math.hypot(data[i]-r,data[i+1]-g,data[i+2]-b)<=tolerance)queue[tail++]=p;}
 add(start);
 while(head<tail){const p=queue[head++],x=p%w,y=(p/w)|0;data[p*4+3]=0;if(x)add(p-1);if(x<w-1)add(p+1);if(y)add(p-w);if(y<h-1)add(p+w);}
 return tail;
}
export function sharpenPixels(data,w,h,amount){
 if(!amount)return;
 const src=new Uint8ClampedArray(data);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=(y*w+x)*4;if(src[i+3]===0)continue;
 for(let ch=0;ch<3;ch++){let p=i+ch;const a=p-4,b=p+4,c=p-w*4,d=p+w*4,alpha=3-ch;const mean=((src[a+alpha]?src[a]:src[p])+(src[b+alpha]?src[b]:src[p])+(src[c+alpha]?src[c]:src[p])+(src[d+alpha]?src[d]:src[p]))/4;data[p]=src[p]+amount*(src[p]-mean);}
 }
}
export function outputDimensions(w,h,scale){
 const width=w*scale,height=h*scale;
 if(width*height>16000000||width>8192||height>8192)throw Error('Output exceeds 16 MP or 8192 px. Choose a smaller scale.');
 return {width,height};
}
function save(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
export function bindImage(root,th){
 const $=s=>root.querySelector(s),original=$('#image-before'),result=$('#image-after'),status=$('.utility-status'),exportBtn=$('[data-image-export]');
 let source=null,filename='designpro-image',seed=null,loadEpoch=0;
 const message=(a,b)=>th?a:b;
 function render(){
 if(!source)return;
 exportBtn.disabled=true;
 try{
 const w=source.width,h=source.height,scale=Number($('#image-scale').value),size=outputDimensions(w,h,scale);
 const work=document.createElement('canvas');work.width=w;work.height=h;const ctx=work.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0);
 let im=ctx.getImageData(0,0,w,h);
 if($('#image-remove').checked){const [x,y]=seed||[0,0];removeConnected(im.data,w,h,x,y,Number($('#image-tolerance').value));}
 sharpenPixels(im.data,w,h,Number($('#image-sharp').value)/100);ctx.putImageData(im,0,0);
 result.width=size.width;result.height=size.height;const out=result.getContext('2d');out.imageSmoothingEnabled=true;out.imageSmoothingQuality='high';
 // Pixel color adjustment (canvas filter lacks support on some Safari versions).
 const brightness=Number($('#image-bright').value)/100,contrast=Number($('#image-contrast').value)/100;
 if(brightness!==1||contrast!==1){for(let i=0;i<im.data.length;i+=4)for(let c=0;c<3;c++)im.data[i+c]=(im.data[i+c]*brightness-128)*contrast+128;ctx.putImageData(im,0,0);}
 out.drawImage(work,0,0,size.width,size.height);result.hidden=false;
 status.textContent=w+' × '+h+' → '+size.width+' × '+size.height+' px · PNG';exportBtn.disabled=false;
 }catch(e){status.textContent=e.message;}
 }
 async function load(file){
 if(!file)return;const epoch=++loadEpoch;
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>25000000){status.textContent=message('รองรับ PNG, JPG, WebP ไม่เกิน 25 MB','Use PNG, JPG or WebP up to 25 MB.');return;}
 const url=URL.createObjectURL(file);
 try{const img=new Image();img.src=url;await img.decode();if(epoch!==loadEpoch||!root.isConnected)return;
 const w=img.naturalWidth,h=img.naturalHeight;outputDimensions(w,h,1);source=document.createElement('canvas');source.width=w;source.height=h;source.getContext('2d').drawImage(img,0,0);
 filename=file.name.replace(/\.[^.]+$/,'');seed=null;original.width=w;original.height=h;original.getContext('2d').drawImage(source,0,0);original.hidden=false;render();
 }catch(e){if(epoch===loadEpoch)status.textContent=e.message||message('เปิดภาพไม่สำเร็จ','Could not read image.');}finally{URL.revokeObjectURL(url);}
 }
 $('#image-file').addEventListener('change',e=>load(e.target.files[0]));
 const drop=$('.image-drop');drop.addEventListener('dragover',e=>e.preventDefault());drop.addEventListener('drop',e=>{e.preventDefault();load(e.dataTransfer.files[0]);});
 original.addEventListener('click',e=>{if(!source)return;const r=original.getBoundingClientRect();seed=[Math.min(source.width-1,Math.max(0,Math.floor((e.clientX-r.left)/r.width*source.width))),Math.min(source.height-1,Math.max(0,Math.floor((e.clientY-r.top)/r.height*source.height)))];$('#image-remove').checked=true;render();});
 root.querySelectorAll('input:not([type=file]),select').forEach(x=>x.addEventListener('change',render));
 $('[data-image-reset]').addEventListener('click',()=>{seed=null;$('#image-remove').checked=false;$('#image-tolerance').value=35;$('#image-bright').value=100;$('#image-contrast').value=100;$('#image-sharp').value=0;$('#image-scale').value=1;render();});
 exportBtn.addEventListener('click',()=>result.toBlob(blob=>{if(blob)save(blob,filename+'-designpro.png');},'image/png'));
}
