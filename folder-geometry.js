// All folder geometry is expressed in millimetres. Presets are reference-only.
export const FOLDER_MASTERS = [
 {id:'portfolio-19',name:'Portfolio · 19 mm',front:231,back:231,height:310,spine:19,hinge:2,wrap:0,bleed:3},
 {id:'binder-35',name:'Binder · 35 mm',front:246,back:246,height:320,spine:35,hinge:6.5,wrap:0,bleed:3},
 {id:'arch-96',name:'Lever Arch · 96 mm',front:277,back:277,height:320,spine:96,hinge:0,wrap:15,bleed:3}
];
export const SURFACES=['outside','inside','label'];
export const MATERIALS=['Duraplast','PP','PVC','Paper','Printed Paper','Custom'];
export const COLORS=['#26345f','#171717','#a32338','#36634e','#73438d','#467eb4','#ded9ce','#ffffff','#777777','#a9c65c','#234fa3','#77b8df','#b8d8e9','#279eaa','#20533e','#4c9654','#c72736','#e48fa9','#ed8934','#efcf45','#765443','#565b61','#bfc3c7'];
export const num=(v,a,b,f)=>v!==''&&Number.isFinite(Number(v))?Math.min(b,Math.max(a,Number(v))):f;
export const hex=v=>/^#[0-9a-f]{6}$/i.test(v||'')?v:'#26345f';
export const round=n=>Math.round(n*1000)/1000;
export function folderGeometry(d,face='outside'){
 const g={front:num(d.front,20,1500,231),back:num(d.back,20,1500,231),height:num(d.height,20,1500,310),spine:num(d.spine,1,400,19),hinge:num(d.hinge,0,50,2)};
 const first=face==='inside'?g.front:g.back, second=face==='inside'?g.back:g.front;
 const width=round(first+second+g.spine+2*g.hinge);
 const wrap=num(face==='inside'?d.innerWrap:d.wrap,0,100,0),bleed=num(face==='inside'?d.innerBleed:d.bleed,0,30,3);
 return {...g,width,wrap,bleed,margin:wrap+bleed,artWidth:round(width+2*(wrap+bleed)),artHeight:round(g.height+2*(wrap+bleed)),panels:[{id:face==='inside'?'front':'back',x:0,w:first},{id:'spine',x:first+g.hinge,w:g.spine},{id:face==='inside'?'back':'front',x:first+2*g.hinge+g.spine,w:second}]};
}
export function pocketPath({x=0,y=0,w,h,notches=[]}){
 // SVG arc, exact semicircle; resize never scales diameter.
 let path=`M${x} ${y}`;
 const edges=[['top',w,(p)=>[x+p,y]],['right',h,p=>[x+w,y+p]],['bottom',w,p=>[x+w-p,y+h]],['left',h,p=>[x,y+h-p]]];
 for(const [side,len,point] of edges){
  const sorted=notches.filter(n=>n.side===side&&n.d>0).map(n=>({r:n.d/2,c:(side==='bottom'||side==='left'?1-n.pos:n.pos)*len})).sort((a,b)=>a.c-b.c);
  let prev=0;
  for(const {r,c} of sorted){if(c-r<prev||c+r>len||r*2>len||r>(side==='top'||side==='bottom'?h:w))continue;path+=` L${point(c-r).join(' ')} A${r} ${r} 0 0 0 ${point(c+r).join(' ')}`;prev=c+r;}
  path+=' L'+point(len).join(' ');
 }
 return path+' Z';
}
export function holePosition(g,h,face){const p=g.panels.find(p=>p.id===h.panel);return {x:p.x+(face==='inside'?p.w-h.x:h.x),y:h.y};}
export function artworkBox(asset,bounds,mode){
 const ratio=asset.width/asset.height,s=mode==='fill'?Math.max(bounds.w/asset.width,bounds.h/asset.height):Math.min(bounds.w/asset.width,bounds.h/asset.height);
 const w=mode==='original'?asset.width:asset.width*s,h=w/ratio;
 return {x:round(bounds.x+(bounds.w-w)/2),y:round(bounds.y+(bounds.h-h)/2),w:round(w),h:round(h)};
}
export function folderChecks(d){
 const issues=[];const add=(text,level='block')=>issues.push({text,level});
 if(!d.verified)add('ยืนยัน Dimension Master และวัสดุจริงก่อนส่งผลิต');
 for(const face of ['outside','inside']){
  const g=folderGeometry(d,face);
  for(const p of d.components.filter(p=>p.type==='pocket'&&p.face===face&&(face!=='inside'||d.innerPocketEnabled!==false))){
   const panel=g.panels.find(q=>q.id===p.panel);
   if(p.x<panel.x||p.y<0||p.x+p.w>panel.x+panel.w+.001||p.y+p.h>g.height+.001)add('ซองล้ำขอบปกหรือรอยพับ: '+face);
   if(p.weld*2>=Math.min(p.w,p.h))add('ระยะเชื่อมกว้างเกินขนาดซอง');
   for(const side of ['top','right','bottom','left']){
    const len=['top','bottom'].includes(side)?p.w:p.h,depth=['top','bottom'].includes(side)?p.h:p.w;
    let end=0;for(const n of p.notches.filter(n=>n.side===side).sort((a,b)=>a.pos-b.pos)){const l=n.pos*len-n.d/2,r=n.pos*len+n.d/2;if(l<end||r>len||n.d/2>depth)add('รอยเว้าเกินขอบหรือซ้อนกัน');end=r;}
   }
  }
  for(const h of d.components.filter(c=>c.type==='hole')){
   const p=g.panels.find(p=>p.id===h.panel),r=h.d/2+h.rim;
   if(h.x-r<0||h.x+r>p.w||h.y-r<0||h.y+r>g.height)add('รูเจาะ/ขอบ Eyelet ล้ำพื้นที่ '+h.panel);
   const pos=holePosition(g,h,face);
   if(d.components.some(c=>c.type==='pocket'&&c.face===face&&(face!=='inside'||d.innerPocketEnabled!==false)&&pos.x+r>c.x&&pos.x-r<c.x+c.w&&pos.y+r>c.y&&pos.y-r<c.y+c.h))add('รูเจาะอาจชนซอง: '+face,'warn');
  }
 }
 for(const face of SURFACES){
  const g=folderGeometry(d,face),b=face==='label'?{x:-d.label.bleed,y:-d.label.bleed,w:d.label.w+2*d.label.bleed,h:d.label.h+2*d.label.bleed}:{x:-g.margin,y:-g.margin,w:g.artWidth,h:g.artHeight};
  for(const a of d.art[face]){
   if(!a.assetId)add('ไม่พบไฟล์ต้นฉบับ');
   if(a.full&&(a.x>b.x+.01||a.y>b.y+.01||a.x+a.w<b.x+b.w-.01||a.y+a.h<b.y+b.h-.01||a.rotation!==0))add('Artwork ไม่ครอบคลุม Bleed / Wrap: '+face);
   if(a.pixels&&Math.min(a.pixels[0]*25.4/a.w,a.pixels[1]*25.4/a.h)<300)add('Effective DPI ต่ำกว่า 300: '+a.name,'warn');
   if(['pdf','ai'].includes(a.format))add('PDF/AI ต้องประกอบไฟล์ในโปรแกรม Prepress จากต้นฉบับ ไม่ใช้ภาพ Preview ผลิต','warn');
  }
 }
 if(d.label.enabled&&(d.label.w>folderGeometry(d).spine||d.label.y+d.label.h>d.height||d.label.y<0))add('ป้ายสันเกินขนาดสันแฟ้ม');
 if(!SURFACES.some(f=>d.art[f].length||d.text[f]))add('ยังไม่มี Artwork / ข้อความ','warn');
 return issues;
}
export function newFolder(){
 const surface=()=>({material:'Duraplast',color:'#26345f',finish:'Matte',code:'',process:'Silkscreen'});
 return {...FOLDER_MASTERS[0],innerWrap:0,innerBleed:3,verified:false,step:1,face:'outside',tool:'Material',coverSync:true,linked:true,surfaces:{outside:surface(),inside:{...surface(),material:'Paper',color:'#ded9ce',process:'No Printing'},spine:surface()},art:{outside:[],inside:[],label:[]},text:{outside:'',inside:'',label:''},label:{enabled:false,w:15,h:150,y:30,bleed:3,color:'#ffffff'},components:[],innerPocketEnabled:true,metalEdge:false,mechanism:false,guides:true,selected:'',angle:35,open:0};
}
export function cleanFolderDraft(input){
 const d=newFolder(),s=input||{};
 for(const k of ['front','back','height','spine','hinge','wrap','bleed','innerWrap','innerBleed'])d[k]=num(s[k],['front','back','height'].includes(k)?20:k==='spine'?1:0,['front','back','height'].includes(k)?1500:k==='spine'?400:k.includes('leed')?30:100,d[k]);
 d.coverSync=typeof s.coverSync==='boolean'?s.coverSync:d.front===d.back;if(d.coverSync&&d.front!==d.back)d.coverSync=false;
 d.id=String(s.id||d.id).slice(0,100);d.name=String(s.name||d.name).slice(0,150);d.verified=s.verified===true;d.step=num(s.step,1,4,1);d.face=[...SURFACES,'3d'].includes(s.face)?s.face:'outside';d.tool=String(s.tool||d.tool).slice(0,50);d.linked=s.linked!==false;d.guides=s.guides!==false;d.mechanism=s.mechanism===true;d.innerPocketEnabled=s.innerPocketEnabled!==false;d.metalEdge=s.metalEdge===true;d.selected=String(s.selected||'').slice(0,100);d.angle=num(s.angle,-180,180,35);d.open=num(s.open,0,180,0);
 for(const k of ['outside','inside','spine']){const o=s.surfaces?.[k]||{};d.surfaces[k]={material:MATERIALS.includes(o.material)?o.material:d.surfaces[k].material,color:hex(o.color||d.surfaces[k].color),finish:o.finish==='Gloss'?'Gloss':'Matte',code:String(o.code||'').slice(0,100),process:['No Printing','Silkscreen','Stamp Foil','Offset','Digital'].includes(o.process)?o.process:d.surfaces[k].process};}
 for(const f of SURFACES){d.text[f]=String(s.text?.[f]||'').slice(0,200);d.art[f]=(Array.isArray(s.art?.[f])?s.art[f]:[]).slice(0,30).filter(a=>/^[a-f0-9-]{20,80}$/i.test(a.assetId||'')).map(a=>({id:String(a.id).slice(0,100),assetId:a.assetId,name:String(a.name).slice(0,255),format:['svg','png','jpg','jpeg','webp','pdf','ai','tif','tiff'].includes(a.format)?a.format:'unknown',width:num(a.width,.1,10000,100),height:num(a.height,.1,10000,100),x:num(a.x,-10000,10000,0),y:num(a.y,-10000,10000,0),w:num(a.w,.1,10000,100),h:num(a.h,.1,10000,100),rotation:num(a.rotation,-360,360,0),opacity:num(a.opacity,0,100,100),full:!!a.full,locked:a.locked!==false,hidden:!!a.hidden,pixels:Array.isArray(a.pixels)?a.pixels.slice(0,2).map(v=>num(v,1,100000,1)):null}));}
 const l=s.label||{};d.label={enabled:!!l.enabled,w:num(l.w,1,400,15),h:num(l.h,1,1500,150),y:num(l.y,0,1500,30),bleed:num(l.bleed,0,30,3),color:hex(l.color||'#ffffff')};
 d.components=(Array.isArray(s.components)?s.components:[]).slice(0,50).filter(c=>['pocket','hole'].includes(c.type)).map(c=>({id:String(c.id).slice(0,100),type:c.type,panel:['front','back','spine'].includes(c.panel)?c.panel:'front',face:c.face==='inside'?'inside':'outside',x:num(c.x,-1500,4000,0),y:num(c.y,-1500,4000,0),w:num(c.w,1,1500,100),h:num(c.h,1,1500,100),d:num(c.d,1,300,25),rim:num(c.rim,0,30,2),eyelet:['silver','gold','black','plain'].includes(c.eyelet)?c.eyelet:'silver',opening:['top','right','bottom','left'].includes(c.opening)?c.opening:'top',weld:num(c.weld,0,30,3),notches:(Array.isArray(c.notches)?c.notches:[]).slice(0,12).map(n=>({side:['top','right','bottom','left'].includes(n.side)?n.side:'top',d:num(n.d,1,300,25),pos:num(n.pos,0,1,.5)}))}));
 return d;
}
