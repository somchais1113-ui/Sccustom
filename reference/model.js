import {newFolder,folderComponents,folderGeometry,componentFaceRect} from '../folder-geometry.js';
// Only for the isolated viewer. All dimensions are visual proxies.
export function horse(db){
 const spec=Object.fromEntries(db.spec.map(s=>[s.field,s.value]));
 const [front,height]=spec.listed_size_mm.split(' x ').map(Number),spine=Number(spec.spine_nominal_mm);
 const inside=db.parts.filter(p=>p.view_id==='inside'),box=name=>inside.find(p=>p.part===name);
 const board=box('lining'),sy=height/(board.y2-board.y1),sx=(front*2+spine)/(board.x2-board.x1);
 const cy=p=>((p.y1+p.y2)/2-board.y1)*sy;
 const d=Object.assign(newFolder(),{id:'horse-reference',front,back:front,height,spine,hinge:0,mechanism:true,angle:47});
 const f=box('finger');
 d.components=[{id:'finger',type:'hole',panel:'spine',face:'outside',x:spine/2,y:cy(f),d:(f.y2-f.y1)*sy,rim:2,eyelet:'silver'}];
 Object.assign(d.label,{enabled:true,w:spine*.8,y:16,h:height*.52});
 const model=folderComponents(d),m=model.mechanism;
 model.slots=['slot_top','slot_bottom'].map(box).map(p=>({panel:'front',x:front-((p.x1+p.x2)/2-board.x1)*sx,y:cy(p),w:(p.x2-p.x1)*sx,h:(p.y2-p.y1)*sy}));
 m.rings=model.slots.map(s=>s.y);
 m.h=m.rings[1]-m.rings[0]+32;m.y=m.rings[0]-16;
 m.x=front-model.slots[0].x-m.w/2;
 model.edges=[{panel:'front',x:front*.28,y:height-3,w:front*.72,h:3,thickness:1}];
 function svg(face,surface=false){
  const g=folderGeometry(d,face),inner=face==='inside',w=g.width,h=g.height;
  const rect=(x,y,a,b,c,r=0)=>`<rect x="${x}" y="${y}" width="${a}" height="${b}" fill="${c}" rx="${r}"/>`;
  const ring=model.holes[0],silver='url(#metal)';
  let a=rect(0,0,w,h,inner?'#e4e4e1':'#39383b')+rect(0,0,w,h,'url(#grain)')+rect(front,0,spine,h,inner?'#d5d6d5':'#222328');
  if(inner){
   for(const x of [35,w-222]){
    a+=rect(x,30,187,290,'#fafafa');
    for(let i=0;i<31;i++)a+=rect(x+9,53+i*8,169,.55,'#bbc0c6');
    a+='<text x="'+(x+10)+'" y="45" font-size="8" fill="#687282">'+(x===35?'CONTENT / INDEX':'REFERENCE')+'</text>';
   }
  }else{
   const l=model.label,x=front+l.x;
   a+=rect(x,l.y,l.w,l.h,'#eee')+rect(x,l.y,l.w,26,'#af2638')+rect(x,l.y+l.h-6,l.w,6,'#af2638')+`<text x="${w/2}" y="34" text-anchor="middle" fill="white" font-size="12">F4</text>`;
  }
  if(!surface){
   a+=`<circle cx="${w/2}" cy="${ring.y}" r="${ring.d/2}" stroke="#bfc3c8" stroke-width="3" fill="#fafafa"/>`;
   for(const s of model.slots){
    const x=inner?front-s.x:front+spine+s.x;
    a+=rect(x-s.w/2-2,s.y-s.h/2-2,s.w+4,s.h+4,silver,8)+rect(x-s.w/2,s.y-s.h/2,s.w,s.h,'#17191e',6);
   }
   const e=componentFaceRect(g,model.edges[0],face);
   a+=rect(e.x,e.y,e.w,e.h,silver);
   if(inner){
    const b=componentFaceRect(g,m,face);
    a+=rect(b.x,b.y,b.w,b.h,silver,3)+rect(b.x+24,b.y-8,6,b.h+31,'#82868a',3);
    for(const y of m.rings)a+=`<ellipse cx="${b.x+b.w/2}" cy="${y}" rx="18" ry="4" fill="none" stroke="#686f77" stroke-width="3"/>`;
   }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="metal"><stop stop-color="#92989e"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#898f96"/></linearGradient><pattern id="grain" width="11" height="13" patternUnits="userSpaceOnUse"><path d="M1 2l3 1M6 8l1 -2M3 11l2 -1" stroke="#aaa" opacity=".24" stroke-width=".6"/></pattern></defs>${a}</svg>`;
 }
 return {d,model,svg};
}
