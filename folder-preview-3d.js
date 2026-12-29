import {folderGeometry,folderAssembly,folderComponents,pocketPoints,pocketWelds} from './folder-geometry.js?v=folder-accessible-size-v1';
import {folderSvg} from './folder-export.js?v=folder-component-engine-v1';
const url='https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
async function texture(THREE,d,face,assets,panel,reference){
 const g=folderGeometry(d,face),svg=(reference?reference.svg(face,true):folderSvg(d,face,assets,'surface')).replace(/width="[^"]+mm" height="[^"]+mm" viewBox="[^"]+"/,`width="${Math.max(1,Math.round(panel.w*3))}" height="${Math.round(g.height*3)}" viewBox="${panel.x} 0 ${panel.w} ${g.height}"`);
 const src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error('Artwork texture unavailable'));i.src=src;});const t=new THREE.Texture(img);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;}finally{URL.revokeObjectURL(src);}
}
function uvMap(THREE,geo,w,h,mirror=false){const a=geo.attributes.position,uv=[];for(let i=0;i<a.count;i++){const u=a.getX(i)/w+.5;uv.push(mirror?1-u:u,a.getY(i)/h+.5);}geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));}
export async function createFolder3D(canvas,d,assets,viewState=null,reference=null){
 const THREE=await import(url),g=folderGeometry(d),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.01,100);
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMappingExposure=1.15;renderer.setClearColor(0xe9ecf1,0);scene.add(new THREE.HemisphereLight(0xffffff,0x9aa7b7,1.5));
 const light=new THREE.DirectionalLight(0xffffff,2.6);light.position.set(2,3,4);scene.add(light);const rim=new THREE.DirectionalLight(0xe3efff,1.4);rim.position.set(-3,2,-2);scene.add(rim);
 // Reflective studio cards make actual configured metal parts read as metal, not gray plastic.
 const envScene=new THREE.Scene();envScene.background=new THREE.Color(0x969da9);
 const envCards=[];
 for(const [x,y,z,w,h,intensity] of [[3,4,2,4,5,4],[-3,2,1,2,4,2],[0,2,-4,5,2,3]]){
  const card=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color().setScalar(intensity),side:THREE.DoubleSide}));card.position.set(x,y,z);card.lookAt(0,0,0);envScene.add(card);envCards.push(card);
 }
 const pmrem=new THREE.PMREMGenerator(renderer),env=pmrem.fromScene(envScene,.035);scene.environment=env.texture;pmrem.dispose();envCards.forEach(c=>{c.geometry.dispose();c.material.dispose();});
 const group=new THREE.Group();scene.add(group);const assembly=folderAssembly(d),scale=1/Math.max(g.width,g.height),H=g.height*scale;
 const innerG=folderGeometry(d,'inside'),components=reference?.model??folderComponents(d);
 const grain=document.createElement('canvas');grain.width=grain.height=128;const ctx=grain.getContext('2d'),im=ctx.createImageData(128,128);let seed=193;for(let i=0;i<im.data.length;i+=4){seed=(seed*1664525+1013904223)>>>0;const x=100+(seed%56);im.data.set([x,x,x,255],i);}ctx.putImageData(im,0,0);
 const bump=new THREE.CanvasTexture(grain);bump.wrapS=bump.wrapT=THREE.RepeatWrapping;bump.repeat.set(18,18);
 const make=async part=>{
  const {id}=part,p=[...g.panels,...g.hinges].find(p=>p.id===id),q=[...innerG.panels,...innerG.hinges].find(p=>p.id===id),w=p.w*scale,depth=part.thickness*scale,isHinge=id.endsWith('-hinge');
  const outside=await texture(THREE,d,'outside',assets,p,reference),inside=await texture(THREE,d,'inside',assets,q,reference);
  const surface=id==='spine'?d.surfaces.spine:d.surfaces.outside;
  const base=new THREE.MeshStandardMaterial({color:new THREE.Color(surface.color).lerp(new THREE.Color(0x333333),.18),roughness:.68}),mat=(map,s)=>new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,roughness:s.finish==='Gloss'?.24:.76,bumpMap:['Duraplast','PP','PVC'].includes(s.material)?bump:null,bumpScale:['Duraplast','PP'].includes(s.material)?.25*scale:s.material==='PVC'?.06*scale:0});
  const outer=mat(outside,surface),inner=mat(inside,d.surfaces.inside);outer.envMapIntensity=.65;inner.envMapIntensity=.5;
  // Only free cover corners are rounded; structural fold edges must meet.
  const shape=new THREE.Shape(),r=Math.min(.9*scale,w/8,H/8),l=id==='back'?r:0,rr=id==='front'?r:0;
  shape.moveTo(-w/2+l,-H/2);shape.lineTo(w/2-rr,-H/2);if(rr)shape.quadraticCurveTo(w/2,-H/2,w/2,-H/2+rr);
  shape.lineTo(w/2,H/2-rr);if(rr)shape.quadraticCurveTo(w/2,H/2,w/2-rr,H/2);shape.lineTo(-w/2+l,H/2);
  if(l)shape.quadraticCurveTo(-w/2,H/2,-w/2,H/2-l);shape.lineTo(-w/2,-H/2+l);if(l)shape.quadraticCurveTo(-w/2,-H/2,-w/2+l,-H/2);shape.closePath();
  const holes=components.holes.filter(c=>c.valid&&c.panel===id);
  for(const h of holes){const path=new THREE.Path();path.absarc((h.x-p.w/2)*scale,(g.height/2-h.y)*scale,h.d/2*scale,0,2*Math.PI,true);shape.holes.push(path);}
  const slots=id==='front'?(components.slots||[]):[];
  const slotPath=(slot,path,pad)=>{
   const x=(slot.x-p.w/2)*scale,y=(g.height/2-slot.y)*scale,a=(slot.w-slot.h)*scale/2,b=(slot.h/2+pad)*scale;
   path.absarc(x+a,y,b,Math.PI/2,-Math.PI/2,true);
   path.absarc(x-a,y,b,-Math.PI/2,Math.PI/2,true);
   path.closePath();return path;
  };
  for(const slot of slots)shape.holes.push(slotPath(slot,new THREE.Path(),0));
  const mesh=new THREE.Group();
  const edge=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:32});
  // Caps are covered by independent front/back surface meshes; physical cutouts pass through all meshes.
  const invisible=new THREE.MeshBasicMaterial({visible:false});
  // At a zero-width hinge, miter the inner board edges to the bisector of the
  // fold, leaving the exterior/dieline edge unchanged. This prevents two solid
  // boards overlapping through their full reference thickness.
  const foldEdges=id==='spine'?[-w/2,w/2]:[id==='front'?-w/2:w/2];
  const miter=assembly.miter*scale;
  const miterInner=(geo,extruded=false)=>{
   if(!miter)return;
   const pos=geo.attributes.position;
   for(let i=0;i<pos.count;i++){
    if(extruded&&Math.abs(pos.getZ(i))>1e-7)continue;
    const x=pos.getX(i),fold=foldEdges.find(v=>Math.abs(x-v)<1e-7);
    if(fold!==undefined)pos.setX(i,x-Math.sign(fold)*miter);
   }
   pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  };
  // At a zero-width hinge, fold-facing side walls are internal to the joint.
  // Keeping them at the same plane as the other board creates depth fighting
  // when closed (visible as dotted light seams). Draw only exposed walls.
  if(g.hinge===0&&!isHinge){
   const positions=edge.attributes.position;
   const groups=edge.groups.map(v=>({...v}));edge.clearGroups();
   for(const group of groups){
    if(group.materialIndex===0){edge.addGroup(group.start,group.count,0);continue;}
    let start=group.start,last=-1;
    for(let i=group.start;i<group.start+group.count;i+=3){
     const isFold=foldEdges.some(x=>[0,1,2].every(j=>Math.abs(positions.getX(i+j)-x)<1e-7));
     const material=isFold?0:1;
     if(last!==-1&&material!==last){edge.addGroup(start,i-start,last);start=i;}last=material;
    }
    if(last!==-1)edge.addGroup(start,group.start+group.count-start,last);
   }
  }
  miterInner(edge,true);mesh.add(new THREE.Mesh(edge,[invisible,base]));
  const og=new THREE.ShapeGeometry(shape,32),ig=new THREE.ShapeGeometry(shape,32);uvMap(THREE,og,w,H);uvMap(THREE,ig,w,H,true);miterInner(ig);outer.side=THREE.FrontSide;inner.side=THREE.BackSide;
  const om=new THREE.Mesh(og,outer),inn=new THREE.Mesh(ig,inner);om.position.z=depth;inn.position.z=0;mesh.add(om,inn);
  // Same physical mm cut/eyelet radius as 2D; no rim on a plain hole.
  for(const h of holes.filter(h=>h.eyelet!=='plain'&&h.rim>0)){
   const ring=new THREE.TorusGeometry((h.d/2+h.rim/2)*scale,h.rim/2*scale,12,64),m=new THREE.MeshStandardMaterial({color:h.eyelet==='gold'?0xc2a35d:h.eyelet==='black'?0x202020:0xc8cbd0,metalness:.85,roughness:.28});
   for(const z of [-h.rim*.15*scale,depth+h.rim*.15*scale]){const item=new THREE.Mesh(ring,m);item.position.set((h.x-p.w/2)*scale,(g.height/2-h.y)*scale,z);mesh.add(item);}
  }
  const metallic=new THREE.MeshStandardMaterial({color:0xbfc5cc,metalness:.85,roughness:.3});
  for(const slot of slots){
   const rim=slotPath(slot,new THREE.Shape(),2);
   rim.holes.push(slotPath(slot,new THREE.Path(),0));
   const geo=new THREE.ExtrudeGeometry(rim,{depth:scale,bevelEnabled:false});
   for(const z of [-scale,depth]){const band=new THREE.Mesh(geo,metallic);band.position.z=z;mesh.add(band);}
  }
  for(const c of components.edges.filter(c=>c.panel===id)){
   const corner=new THREE.Mesh(new THREE.BoxGeometry(c.w*scale,c.h*scale,depth+c.thickness*scale),metallic);
   corner.position.set((c.x+c.w/2-p.w/2)*scale,(g.height/2-c.y-c.h/2)*scale,depth/2);mesh.add(corner);
  }
  // Same validated semicircle contour in both SVG and Three, mirrored on inside.
  for(const c of components.pockets.filter(c=>c.valid&&c.panel===id)){
   const flip=c.face==='inside',pg=flip?q:p,sign=flip?-1:1,x=(c.x-pg.x-pg.w/2)*scale*sign,y=(g.height/2-c.y)*scale;
   const sh=new THREE.Shape();pocketPoints(c).forEach(([u,v],i)=>{const px=sign*u*scale,py=-v*scale;if(i===0)sh.moveTo(px,py);else sh.lineTo(px,py);});sh.closePath();
   const z=flip?-.6*scale:depth+.6*scale,pgm=new THREE.ShapeGeometry(sh,32),pocket=new THREE.Mesh(pgm,new THREE.MeshPhysicalMaterial({color:0xe7f0ff,transparent:true,opacity:.29,roughness:.23,metalness:0,side:THREE.DoubleSide,depthWrite:false}));
   pocket.position.set(x,y,z);mesh.add(pocket);
   const weldMat=new THREE.LineBasicMaterial({color:0xadb9c5,transparent:true,opacity:.65});
   for(const l of pocketWelds(c)){const geom=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x+sign*l.x1*scale,y-l.y1*scale,z+sign*.08*scale),new THREE.Vector3(x+sign*l.x2*scale,y-l.y2*scale,z+sign*.08*scale)]);mesh.add(new THREE.Line(geom,weldMat));}
  }
  // Reference ring/lever-arch hardware follows panel-local geometry. No inferred
  // factory drilling or mechanical motion; plate and metal loops are visual only.
  const spec=components.mechanism;
  if(spec?.panel===id){
   const cx=(spec.x+spec.w/2-p.w/2)*scale,cy=(g.height-spec.y*2-spec.h)/2*scale;
   const plate=new THREE.Mesh(new THREE.BoxGeometry(spec.w*scale,spec.h*scale,spec.plate*scale),metallic);plate.position.set(cx,cy,-spec.plate/2*scale);mesh.add(plate);
   const r=spec.radius*scale,t=spec.tube*scale;
   for(const y of spec.rings){const ring=new THREE.Mesh(new THREE.TorusGeometry(r,t,12,64),metallic);ring.rotation.x=Math.PI/2;ring.position.set(cx,(g.height/2-y)*scale,-(spec.plate+spec.radius)*scale);mesh.add(ring);}
   if(spec.lever){const lever=new THREE.Mesh(new THREE.BoxGeometry(spec.w*.65*scale,spec.tube*3*scale,spec.tube*2*scale),metallic);lever.rotation.z=-.25;lever.position.set(cx,cy,-(spec.plate+spec.tube)*scale);mesh.add(lever);}
  }else if(!slots.length&&!components.edges.some(c=>c.panel===id))metallic.dispose();
  // Keep the outside plane at local z=0, including existing attached components.
  const pivot=new THREE.Group();mesh.position.z=-depth;pivot.add(mesh);pivot.position.set(part.x*scale,0,part.z*scale);pivot.rotation.y=part.rotationY;return pivot;
 };
 try{
 const pieces=await Promise.all(assembly.parts.map(make));group.add(...pieces);
 // The scene stays business-geometry driven. Adopt Cycle 02.3's demand-based
 // scheduling and preserve orbit when the surrounding panel is rebuilt.
 const initialAz=(d.angle+10)*Math.PI/180;
 let az=viewState?.az??initialAz,el=viewState?.el??.32,zoom=viewState?.zoom??1,down=null,frame=0,disposed=false,spinStart=0,spinAz=0;
 group.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(group),sphere=bounds.getBoundingSphere(new THREE.Sphere());
 // A real perspective grid and a soft contact shadow, independent of dieline dimensions.
 const floorY=bounds.min.y-.0025,gridCanvas=document.createElement('canvas');gridCanvas.width=gridCanvas.height=1024;
 const gc=gridCanvas.getContext('2d');gc.strokeStyle='rgba(113,132,155,.40)';gc.lineWidth=1.3;for(let i=0;i<=1024;i+=64){gc.beginPath();gc.moveTo(i,0);gc.lineTo(i,1024);gc.moveTo(0,i);gc.lineTo(1024,i);gc.stroke();}
 gc.globalCompositeOperation='destination-in';const fade=gc.createRadialGradient(512,512,100,512,512,505);fade.addColorStop(0,'rgba(0,0,0,1)');fade.addColorStop(.66,'rgba(0,0,0,.7)');fade.addColorStop(1,'rgba(0,0,0,0)');gc.fillStyle=fade;gc.fillRect(0,0,1024,1024);
 const grid=new THREE.Mesh(new THREE.PlaneGeometry(3.2,3.2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(gridCanvas),transparent:true,depthWrite:false}));grid.rotation.x=-Math.PI/2;grid.position.set(sphere.center.x,floorY,sphere.center.z);scene.add(grid);
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
 const shctx=shadowCanvas.getContext('2d'),gradient=shctx.createRadialGradient(64,64,4,64,64,64);gradient.addColorStop(0,'rgba(27,38,58,.34)');gradient.addColorStop(.43,'rgba(27,38,58,.17)');gradient.addColorStop(1,'rgba(27,38,58,0)');shctx.fillStyle=gradient;shctx.fillRect(0,0,128,128);
 const shadowMap=new THREE.CanvasTexture(shadowCanvas),shadow=new THREE.Mesh(new THREE.PlaneGeometry(Math.max(.32,(bounds.max.x-bounds.min.x)*1.9),Math.max(.45,(bounds.max.z-bounds.min.z)*1.9)),new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,opacity:.85}));shadow.rotation.x=-Math.PI/2;shadow.position.set(sphere.center.x,floorY+.001,sphere.center.z);scene.add(shadow);

 let lastW=0,lastH=0;
 const draw=(time=performance.now())=>{frame=0;if(disposed||document.hidden||!canvas.isConnected)return;
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
  if(w!==lastW||h!==lastH){lastW=w;lastH=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  const vf=THREE.MathUtils.degToRad(camera.fov/2),hf=Math.atan(Math.tan(vf)*camera.aspect);
  if(spinStart){const t=Math.min(1,(time-spinStart)/3200);az=spinAz+t*Math.PI*2;if(t===1)spinStart=0;}
  const distance=Math.max(.2,sphere.radius/Math.sin(Math.min(vf,hf)))*1.22*zoom;
  const target=sphere.center.clone();target.y-=H*.055;camera.position.set(distance*Math.sin(az)*Math.cos(el),distance*Math.sin(el),distance*Math.cos(az)*Math.cos(el)).add(target);camera.lookAt(target);renderer.render(scene,camera);if(spinStart)requestDraw();
 };
 const requestDraw=()=>{if(!disposed&&!frame&&!document.hidden)frame=requestAnimationFrame(draw);};
 const visibility=()=>{if(document.hidden){if(frame)cancelAnimationFrame(frame);frame=0;}else requestDraw();};
 const start=ev=>{spinStart=0;down=[ev.clientX,ev.clientY];canvas.setPointerCapture(ev.pointerId);};
 const move=ev=>{if(!down)return;az+=(ev.clientX-down[0])*.012;el=Math.max(-1.2,Math.min(1.2,el+(ev.clientY-down[1])*.012));down=[ev.clientX,ev.clientY];requestDraw();};
 const stop=()=>down=null;
 const wheel=ev=>{if(canvas.closest('.folder-workspace')&&!ev.ctrlKey&&!ev.metaKey)return;ev.preventDefault();zoom=Math.max(.75,Math.min(2.5,zoom*Math.exp(ev.deltaY*.001)));requestDraw();};
 canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('wheel',wheel,{passive:false});
 const resize=new ResizeObserver(requestDraw);resize.observe(canvas);document.addEventListener('visibilitychange',visibility);draw();
 return {getView:()=>({az,el,zoom}),resetView(){spinStart=0;az=initialAz;el=.32;zoom=1;requestDraw();},spin(){if(spinStart){spinStart=0;return;}spinAz=az;spinStart=performance.now();requestDraw();},dispose(){
  disposed=true;if(frame)cancelAnimationFrame(frame);resize.disconnect();document.removeEventListener('visibilitychange',visibility);
  canvas.removeEventListener('pointerdown',start);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',stop);canvas.removeEventListener('pointercancel',stop);canvas.removeEventListener('wheel',wheel);
  const geometries=new Set(),materials=new Set(),textures=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of [].concat(o.material||[])){materials.add(m);if(m.map)textures.add(m.map);}});
  for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();bump.dispose();env.dispose();renderer.dispose();
 }};

 }catch(err){bump.dispose();env.dispose();renderer.dispose();throw err;}
}
