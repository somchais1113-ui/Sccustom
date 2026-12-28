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
// One source of truth for persisted/editable dimensions and preview geometry.
export const FOLDER_DIMENSIONS={front:[20,1500],back:[20,1500],height:[20,1500],spine:[1,400],hinge:[0,50],wrap:[0,100],bleed:[0,30],innerWrap:[0,100],innerBleed:[0,30]};
export const BOARD_DIMENSIONS=['front','back','height','spine','hinge'];
const isDimension=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v));
export function setFolderDimension(d,key,value){
 const bounds=FOLDER_DIMENSIONS[key];
 if(!bounds||!isDimension(value)||Number(value)<bounds[0]||Number(value)>bounds[1])return false;
 const v=round(Number(value)),peer=key==='front'?'back':key==='back'?'front':null;
 if(d[key]===v&&(!peer||!d.coverSync||d[peer]===v))return false;
 const before=BOARD_DIMENSIONS.includes(key)?componentPanels(d):null;
 d[key]=v;if(peer&&d.coverSync)d[peer]=v;
 if(before)reanchorPockets(d,before);
 if(BOARD_DIMENSIONS.includes(key)){d.id='custom';d.name='Custom size';}
 d.verified=false;return true;
}
export function setFolderCoverSync(d,enabled){
 d.coverSync=!!enabled;
 if(d.coverSync&&d.back!==d.front)setFolderDimension(d,'front',d.front);
}
export function selectFolderMaster(d,id){
 const m=FOLDER_MASTERS.find(x=>x.id===id);
 if(m){const before=componentPanels(d);Object.assign(d,m);reanchorPockets(d,before);}else{d.id='custom';d.name='Custom size';}
 d.verified=false;
}
export function folderGeometry(d,face='outside'){
 const g=Object.fromEntries(BOARD_DIMENSIONS.map(k=>[k,round(isDimension(d[k])?num(d[k],...FOLDER_DIMENSIONS[k],FOLDER_MASTERS[0][k]):FOLDER_MASTERS[0][k])]));
 const first=face==='inside'?g.front:g.back, second=face==='inside'?g.back:g.front;
 const width=round(first+second+g.spine+2*g.hinge);
 const wrap=num(face==='inside'?d.innerWrap:d.wrap,0,100,0),bleed=num(face==='inside'?d.innerBleed:d.bleed,0,30,3);
 const inside=face==='inside',spineX=round(first+g.hinge),secondX=round(spineX+g.spine+g.hinge);
 return {...g,width,wrap,bleed,margin:wrap+bleed,artWidth:round(width+2*(wrap+bleed)),artHeight:round(g.height+2*(wrap+bleed)),panels:[{id:inside?'front':'back',x:0,w:first},{id:'spine',x:spineX,w:g.spine},{id:inside?'back':'front',x:secondX,w:second}],hinges:g.hinge>0?[{id:inside?'front-hinge':'back-hinge',x:first,w:g.hinge},{id:inside?'back-hinge':'front-hinge',x:round(spineX+g.spine),w:g.hinge}]:[]};
}
// Reference thickness for visualization only; factory board caliper is not known.
export const REFERENCE_BOARD_THICKNESS=2.5;
export const REFERENCE_HINGE_THICKNESS=.35;
// Pose is in mm, with the spine centered at x=0 and the exterior surface at z=0.
// Open 0 = closed, 180 = flat. A flexible hinge strip is approximated by its
// bisector; the outer edges meet exactly and the flat pose equals the dieline.
export function folderAssembly(d){
 const g=folderGeometry(d),open=num(d.open,0,180,0),angle=(180-open)*Math.PI/360;
 const parts=[{id:'spine',w:g.spine,x:0,z:0,rotationY:0,thickness:REFERENCE_BOARD_THICKNESS}];
 for(const [id,sign] of [['back',-1],['front',1]]){
  const root=sign*g.spine/2,hx=sign*g.hinge*Math.cos(angle/2),hz=-g.hinge*Math.sin(angle/2);
  if(g.hinge>0)parts.push({id:id+'-hinge',w:g.hinge,x:root+hx/2,z:hz/2,rotationY:sign*angle/2,thickness:REFERENCE_HINGE_THICKNESS});
  parts.push({id,w:g[id],x:root+hx+sign*g[id]*Math.cos(angle)/2,z:hz-g[id]*Math.sin(angle)/2,rotationY:sign*angle,thickness:REFERENCE_BOARD_THICKNESS});
 }
 const miter=g.hinge===0?Math.min(REFERENCE_BOARD_THICKNESS*Math.tan(angle/2),g.spine*.49,g.front*.49,g.back*.49):0;
 return {height:g.height,width:g.width,open,parts,miter,referenceThickness:true,
  closedClearance:g.spine+2*g.hinge*Math.SQRT1_2-2*REFERENCE_BOARD_THICKNESS};
}
// Physical coordinates: holes/hardware use outside panel-local x; pockets use
// face-specific board x in saved drafts, reanchored when preceding panels change.
const panelFor=(d,face,id)=>folderGeometry(d,face).panels.find(p=>p.id===id);
function componentPanels(d){return Object.fromEntries(['outside','inside'].map(f=>[f,folderGeometry(d,f).panels]));}
function reanchorPockets(d,before){for(const p of d.components||[]){if(p.type!=='pocket')continue;const old=before[p.face]?.find(q=>q.id===p.panel),next=panelFor(d,p.face,p.panel);if(old&&next)p.x=round(p.x-old.x+next.x);}}
export function moveFolderComponentPanel(d,c,panel){
 const g=folderGeometry(d,c.type==='pocket'?c.face:'outside'),old=g.panels.find(p=>p.id===c.panel),next=g.panels.find(p=>p.id===panel);
 if(!old||!next)return false;
 if(c.type==='pocket')c.x=round(next.x+Math.max(0,Math.min(next.w-c.w,c.x-old.x)));
 else if(c.type==='hole'){const r=holeOuterRadius(c),m=g.hinge===0?Math.min(REFERENCE_BOARD_THICKNESS,g.spine*.49):0,l=panel==='back'?0:m,h=next.w-(panel==='front'?0:m);c.x=round(h-l>=2*r?Math.max(l+r,Math.min(h-r,c.x)):(l+h)/2);}
 c.panel=panel;return true;
}
export const holeOuterRadius=h=>h.d/2+(h.eyelet==='plain'?0:h.rim||0);
export function holePosition(g,h,face){const p=g.panels.find(p=>p.id===h.panel);return {x:p.x+(face==='inside'?p.w-h.x:h.x),y:h.y};}
export function newFolderHole(d,id){
 const g=folderGeometry(d),m=g.hinge===0?Math.min(REFERENCE_BOARD_THICKNESS,g.spine*.49):0,panel=g.spine-2*m>=7?'spine':'back',p=g.panels.find(p=>p.id===panel);
 const min=panel==='spine'?m:0,max=p.w-m,rim=2,D=Math.min(25,max-min-2*rim-2,g.height-2*rim-2),r=D/2+rim,x=round((min+max)/2);
 const candidates=[.85,.65,.45,.25,.15].map(f=>round(Math.max(r+1,Math.min(g.height*f,g.height-r-1))));
 const y=candidates.find(y=>!(d.components||[]).some(c=>c.type==='hole'&&c.panel===panel&&Math.hypot(c.x-x,c.y-y)<holeOuterRadius(c)+r+1))??candidates[0];
 return {id,type:'hole',panel,face:'outside',x,y,d:round(D),rim,eyelet:'silver'};
}
export function newFolderPocket(d,face,id){
 const g=folderGeometry(d,face),p=g.panels.find(p=>p.id==='front'),w=Math.min(185,p.w-8),h=Math.min(170,g.height-10),diam=Math.min(25,w*.8,2*h*.8);
 return {id,type:'pocket',face,panel:'front',x:round(p.x+(p.w-w)/2),y:g.height-h-5,w,h,weld:Math.min(3,w/4,h/4),opening:'top',notches:[{side:'top',pos:.5,d:round(diam)}]};
}
// Shared contour segments in pocket-local mm, clockwise in screen coordinates.
// Each semicircle points inward; notation positions always from left/top.
export function pocketContour(p){
 const {w,h}=p,segments=[{kind:'move',x:0,y:0}],invalid=[],notches=[];
 const edges=[['top',w,h,t=>[t,0],[0,1]],['right',h,w,t=>[w,t],[-1,0]],['bottom',w,h,t=>[w-t,h],[0,-1]],['left',h,w,t=>[0,h-t],[1,0]]];
 for(const [side,len,depth,point,inward] of edges){
  let end=0;
  const sorted=(p.notches||[]).filter(n=>n.side===side).map(n=>({n,r:n.d/2,c:(side==='bottom'||side==='left'?1-n.pos:n.pos)*len})).sort((a,b)=>a.c-b.c);
  for(const {n,r,c} of sorted){const [cx,cy]=point(c);if(!Number.isFinite(r+c)||r<=0||c-r<end-1e-6||c+r>len+1e-6||r>depth||notches.some(q=>Math.hypot(cx-q.cx,cy-q.cy)<r+q.r-1e-6)){invalid.push(n);continue;}
   const [x,y]=point(c-r),[ex,ey]=point(c+r);segments.push({kind:'line',x,y},{kind:'arc',x:ex,y:ey,cx,cy,r,inward,start:[x,y]});notches.push({cx,cy,r,side});end=c+r;
  }
  const [x,y]=point(len);segments.push({kind:'line',x,y});
 }
 return {segments,invalid,notches};
}
export function pocketPath(p){const x=p.x||0,y=p.y||0;return pocketContour(p).segments.map(s=>s.kind==='move'?'M'+(s.x+x)+' '+(s.y+y):s.kind==='line'?'L'+(s.x+x)+' '+(s.y+y):'A'+s.r+' '+s.r+' 0 0 0 '+(s.x+x)+' '+(s.y+y)).join(' ')+' Z';}
export function pocketPoints(p){const out=[];for(const s of pocketContour(p).segments){if(s.kind!=='arc'){out.push([s.x,s.y]);continue;}const dx=s.start[0]-s.cx,dy=s.start[1]-s.cy;for(let i=1;i<=32;i++){const t=Math.PI*i/32;out.push([s.cx+dx*Math.cos(t)+s.inward[0]*s.r*Math.sin(t),s.cy+dy*Math.cos(t)+s.inward[1]*s.r*Math.sin(t)]);}}return out;}
export function pocketWelds(p){const {w,h}=p,t=p.weld/2;if(!(t>0&&t*4<Math.min(w,h)))return [];return [{side:'top',x1:t,y1:t,x2:w-t,y2:t},{side:'right',x1:w-t,y1:t,x2:w-t,y2:h-t},{side:'bottom',x1:t,y1:h-t,x2:w-t,y2:h-t},{side:'left',x1:t,y1:t,x2:t,y2:h-t}].filter(l=>l.side!==p.opening);}
const boxOverlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
export function folderComponents(d){
 const g=folderGeometry(d),issues=[],issue=(text,level='block')=>issues.push({text,level}),holes=[],pockets=[],edges=[];
 const raw=d.components||[],miter= g.hinge===0?Math.min(REFERENCE_BOARD_THICKNESS,g.spine*.49):0;
 for(const h of raw.filter(c=>c.type==='hole')){
  const p=g.panels.find(p=>p.id===h.panel),r=holeOuterRadius(h),left=h.panel==='back'?0:miter,right=h.panel==='front'?0:miter;
  const valid=!!p&&h.x-r>=left&&h.x+r<=p.w-right&&h.y-r>=0&&h.y+r<=g.height&&h.d>0;
  if(!valid)issue('รูเจาะ/ขอบ Eyelet ล้ำพื้นที่ '+h.panel+' หรือรอยพับ');
  holes.push({...h,r,valid});
 }
 for(let i=0;i<holes.length;i++)for(let j=i+1;j<holes.length;j++){const a=holes[i],b=holes[j];if(a.panel===b.panel&&Math.hypot(a.x-b.x,a.y-b.y)<a.r+b.r){issue('รูเจาะ/ขอบ Eyelet ซ้อนกัน: '+a.panel);a.valid=b.valid=false;}}
 for(const p of raw.filter(c=>c.type==='pocket'&&(c.face!=='inside'||d.innerPocketEnabled!==false))){
  const panel=panelFor(d,p.face,p.panel),c=pocketContour(p),fits=!!panel&&p.x>=panel.x&&p.y>=0&&p.x+p.w<=panel.x+panel.w+.001&&p.y+p.h<=g.height+.001&&p.w>0&&p.h>0;
  const weldOK=p.weld*2<Math.min(p.w,p.h);
  if(!fits)issue('ซองล้ำขอบปกหรือรอยพับ: '+p.face);if(!weldOK)issue('ระยะเชื่อมกว้างเกินขนาดซอง');
  if(c.invalid.length)issue('รอยเว้าเกินขอบหรือซ้อนกัน');
  if(c.notches.some(n=>n.side!==p.opening)&&p.weld>0)issue('รอยเว้าอยู่ด้านเชื่อมซอง: '+p.face,'warn');
  pockets.push({...p,valid:fits&&weldOK&&!c.invalid.length});
 }
 for(let i=0;i<pockets.length;i++)for(let j=i+1;j<pockets.length;j++)if(pockets[i].face===pockets[j].face&&boxOverlap(pockets[i],pockets[j]))issue('ซองซ้อนกัน: '+pockets[i].face,'warn');
 for(const h of holes.filter(h=>g.panels.some(p=>p.id===h.panel)))for(const p of pockets){const at=holePosition(folderGeometry(d,p.face),h,p.face);if(boxOverlap({x:at.x-h.r,y:at.y-h.r,w:2*h.r,h:2*h.r},p))issue('รูเจาะอาจชนซอง: '+p.face,'warn');}
 if(d.metalEdge)for(const id of ['front','back']){
  const p=g.panels.find(p=>p.id===id),len=Math.min(15,p.w/4,g.height/4),th=Math.min(1.2,len/3),x=id==='front'?p.w-len:0;
  for(const y of [0,g.height-len]){edges.push({panel:id,x,y:y===0?0:g.height-th,w:len,h:th,thickness:th});edges.push({panel:id,x:id==='front'?p.w-th:0,y:y===0?th:y,w:th,h:len-th,thickness:th});}
 }
 for(const h of holes)for(const e of edges)if(h.panel===e.panel&&boxOverlap({x:h.x-h.r,y:h.y-h.r,w:2*h.r,h:2*h.r},e))issue('รูเจาะชนขอบเหล็ก: '+h.panel,'warn');
 let mechanism=null;
 if(d.mechanism){
  const arch=d.id==='arch-96'||g.spine>=70,panel=arch?'back':'spine',p=g.panels.find(p=>p.id===panel),clear=folderAssembly(d).closedClearance;
  const radius=Math.min(arch?18:14,(clear-1.5)/2.5,p.w*.24,g.height*.16),tube=Math.min(2,Math.max(.6,radius*.12)),w=Math.min(arch?38:24,p.w*.72),h=g.height*.72;
  if(radius<1.5||w<3)issue('สันแฟ้มแคบเกินสำหรับกลไกอ้างอิง');
  else{const x=arch?p.w-w-4:(p.w-w)/2,y=(g.height-h)/2;mechanism={type:arch?'lever-arch':'ring',panel,x,y,w,h,radius,tube,plate:Math.min(1.4,radius*.3),rings:[y+h*.22,y+h*.78],lever:arch};
   const ip=panelFor(d,'inside',panel),foot={x:ip.x+ip.w-x-w,y,w,h};
   if(pockets.some(p=>p.face==='inside'&&boxOverlap(p,foot)))issue('กลไกอาจชนซองภายใน','warn');
   if(holes.some(a=>a.panel===panel&&boxOverlap({x:a.x-a.r,y:a.y-a.r,w:a.r*2,h:a.r*2},{x,y,w,h})))issue('รูเจาะอาจชนฐานกลไก','warn');
  }
 }
 const label={...d.label,x:(g.spine-d.label.w)/2,panel:'spine',valid:d.label.w<=g.spine&&d.label.y>=0&&d.label.y+d.label.h<=g.height};
 if(label.enabled&&!label.valid)issue('ป้ายสันเกินขนาดสันแฟ้ม');
 if(label.enabled&&holes.some(h=>h.panel==='spine'&&boxOverlap({x:h.x-h.r,y:h.y-h.r,w:h.r*2,h:h.r*2},label)))issue('ป้ายสันอาจทับรูเจาะ','warn');
 return {holes,pockets,edges,mechanism,label,issues};
}
// Portrait spine labels read along their long axis; keep the same text layout
// in editor, proof and assembled surface. Dimensions remain mm.
export function spineLabelTextLayout(label,text){
 const vertical=label.h>label.w*2,advance=vertical?label.h:label.w,cross=vertical?label.w:label.h;
 return {x:label.w/2,y:label.h/2,rotation:vertical?-90:0,fontSize:round(Math.min(8,cross*.65,advance*.86/Math.max(1,Array.from(String(text||'')).length)))};
}
export function componentFaceRect(g,part,face){const p=g.panels.find(p=>p.id===part.panel);return {...part,x:p.x+(face==='inside'?p.w-part.x-part.w:part.x)};}
export function artworkBox(asset,bounds,mode){
 const ratio=asset.width/asset.height,s=mode==='fill'?Math.max(bounds.w/asset.width,bounds.h/asset.height):Math.min(bounds.w/asset.width,bounds.h/asset.height);
 const w=mode==='original'?asset.width:asset.width*s,h=w/ratio;
 return {x:round(bounds.x+(bounds.w-w)/2),y:round(bounds.y+(bounds.h-h)/2),w:round(w),h:round(h)};
}
export function folderChecks(d){
 const issues=[];const add=(text,level='block')=>issues.push({text,level});
 if(!d.verified)add('ยืนยัน Dimension Master และวัสดุจริงก่อนส่งผลิต');
 if(folderAssembly(d).closedClearance<0)add('สันแคบกว่าความหนาปกจำลองเมื่อปิด — โปรดตรวจ Caliper และบานพับจริง','warn');
 issues.push(...folderComponents(d).issues);
 for(const face of SURFACES){
  const g=folderGeometry(d,face),b=face==='label'?{x:-d.label.bleed,y:-d.label.bleed,w:d.label.w+2*d.label.bleed,h:d.label.h+2*d.label.bleed}:{x:-g.margin,y:-g.margin,w:g.artWidth,h:g.artHeight};
  for(const a of d.art[face]){
   if(!a.assetId)add('ไม่พบไฟล์ต้นฉบับ');
   if(a.full&&(a.x>b.x+.01||a.y>b.y+.01||a.x+a.w<b.x+b.w-.01||a.y+a.h<b.y+b.h-.01||a.rotation!==0))add('Artwork ไม่ครอบคลุม Bleed / Wrap: '+face);
   if(a.pixels&&Math.min(a.pixels[0]*25.4/a.w,a.pixels[1]*25.4/a.h)<300)add('Effective DPI ต่ำกว่า 300: '+a.name,'warn');
   if(['pdf','ai'].includes(a.format))add('PDF/AI ต้องประกอบไฟล์ในโปรแกรม Prepress จากต้นฉบับ ไม่ใช้ภาพ Preview ผลิต','warn');
  }
 }
 if(!SURFACES.some(f=>d.art[f].length||d.text[f]))add('ยังไม่มี Artwork / ข้อความ','warn');
 return issues;
}
export function newFolder(){
 const surface=()=>({material:'Duraplast',color:'#26345f',finish:'Matte',code:'',process:'Silkscreen'});
 return {...FOLDER_MASTERS[0],innerWrap:0,innerBleed:3,verified:false,step:1,face:'outside',tool:'Material',coverSync:true,linked:true,surfaces:{outside:surface(),inside:{...surface(),material:'Paper',color:'#ded9ce',process:'No Printing'},spine:surface()},art:{outside:[],inside:[],label:[]},text:{outside:'',inside:'',label:''},label:{enabled:false,w:15,h:150,y:30,bleed:3,color:'#ffffff'},components:[],innerPocketEnabled:true,metalEdge:false,mechanism:false,guides:true,selected:'',angle:35,open:0};
}
export function cleanFolderDraft(input){
 const d=newFolder(),s=input||{};
 for(const [k,bounds] of Object.entries(FOLDER_DIMENSIONS))if(isDimension(s[k]))d[k]=round(num(s[k],...bounds,d[k]));
 d.coverSync=typeof s.coverSync==='boolean'?s.coverSync:d.front===d.back;if(d.coverSync&&d.front!==d.back)d.coverSync=false;
 d.id=String(s.id||d.id).slice(0,100);d.name=String(s.name||d.name).slice(0,150);d.verified=s.verified===true&&!Object.keys(FOLDER_DIMENSIONS).some(k=>isDimension(s[k])&&Number(s[k])!==d[k]);const master=FOLDER_MASTERS.find(m=>m.id===d.id);if(!master||BOARD_DIMENSIONS.some(k=>master[k]!==d[k])){d.id='custom';d.name='Custom size';}else d.name=master.name;d.step=num(s.step,1,4,1);d.face=[...SURFACES,'3d'].includes(s.face)?s.face:d.face;d.tool=String(s.tool||d.tool).slice(0,50);d.linked=s.linked!==false;d.guides=s.guides!==false;d.mechanism=s.mechanism===true;d.innerPocketEnabled=s.innerPocketEnabled!==false;d.metalEdge=s.metalEdge===true;d.selected=String(s.selected||'').slice(0,100);d.angle=num(s.angle,-180,180,35);d.open=num(s.open,0,180,0);
 for(const k of ['outside','inside','spine']){const o=s.surfaces?.[k]||{};d.surfaces[k]={material:MATERIALS.includes(o.material)?o.material:d.surfaces[k].material,color:hex(o.color||d.surfaces[k].color),finish:o.finish==='Gloss'?'Gloss':'Matte',code:String(o.code||'').slice(0,100),process:['No Printing','Silkscreen','Stamp Foil','Offset','Digital'].includes(o.process)?o.process:d.surfaces[k].process};}
 for(const f of SURFACES){d.text[f]=String(s.text?.[f]||'').slice(0,200);d.art[f]=(Array.isArray(s.art?.[f])?s.art[f]:[]).slice(0,30).filter(a=>/^[a-f0-9-]{20,80}$/i.test(a.assetId||'')).map(a=>({id:String(a.id).slice(0,100),assetId:a.assetId,name:String(a.name).slice(0,255),format:['svg','png','jpg','jpeg','webp','pdf','ai','tif','tiff'].includes(a.format)?a.format:'unknown',width:num(a.width,.1,10000,100),height:num(a.height,.1,10000,100),x:num(a.x,-10000,10000,0),y:num(a.y,-10000,10000,0),w:num(a.w,.1,10000,100),h:num(a.h,.1,10000,100),rotation:num(a.rotation,-360,360,0),opacity:num(a.opacity,0,100,100),full:!!a.full,locked:a.locked!==false,hidden:!!a.hidden,pixels:Array.isArray(a.pixels)?a.pixels.slice(0,2).map(v=>num(v,1,100000,1)):null}));}
 const l=s.label||{};d.label={enabled:!!l.enabled,w:num(l.w,1,400,15),h:num(l.h,1,1500,150),y:num(l.y,0,1500,30),bleed:num(l.bleed,0,30,3),color:hex(l.color||'#ffffff')};
 d.components=(Array.isArray(s.components)?s.components:[]).slice(0,50).filter(c=>['pocket','hole'].includes(c.type)).map(c=>({id:String(c.id).slice(0,100),type:c.type,panel:['front','back','spine'].includes(c.panel)?c.panel:'front',face:c.face==='inside'?'inside':'outside',x:num(c.x,-1500,4000,0),y:num(c.y,-1500,4000,0),w:num(c.w,1,1500,100),h:num(c.h,1,1500,100),d:num(c.d,1,300,25),rim:num(c.rim,0,30,2),eyelet:['silver','gold','black','plain'].includes(c.eyelet)?c.eyelet:'silver',opening:['top','right','bottom','left'].includes(c.opening)?c.opening:'top',weld:num(c.weld,0,30,3),notches:(Array.isArray(c.notches)?c.notches:[]).slice(0,12).map(n=>({side:['top','right','bottom','left'].includes(n.side)?n.side:'top',d:num(n.d,1,300,25),pos:num(n.pos,0,1,.5)}))}));
 return d;
}
