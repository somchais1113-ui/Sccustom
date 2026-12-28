import {folderGeometry} from './folder-geometry.js';
import {folderSvg} from './folder-export.js';
const url='https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
async function texture(THREE,d,face,assets,panel){
 const g=folderGeometry(d,face),svg=folderSvg(d,face,assets,'surface').replace(/width="[^"]+mm" height="[^"]+mm" viewBox="[^"]+"/,`width="${Math.max(1,Math.round(panel.w*3))}" height="${Math.round(g.height*3)}" viewBox="${panel.x} 0 ${panel.w} ${g.height}"`);
 const src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error('Artwork texture unavailable'));i.src=src;});const t=new THREE.Texture(img);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;}finally{URL.revokeObjectURL(src);}
}
function uvMap(THREE,geo,w,h,mirror=false){const a=geo.attributes.position,uv=[];for(let i=0;i<a.count;i++){const u=a.getX(i)/w+.5;uv.push(mirror?1-u:u,a.getY(i)/h+.5);}geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));}
export async function createFolder3D(canvas,d,assets,viewState=null){
 const THREE=await import(url),g=folderGeometry(d),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.01,100);
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.setClearColor(0xe9ecf1,0);scene.add(new THREE.HemisphereLight(0xffffff,0x667080,2));
 const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(2,3,4);scene.add(light);const rim=new THREE.DirectionalLight(0xe3efff,1);rim.position.set(-3,2,-2);scene.add(rim);
 const group=new THREE.Group();scene.add(group);const scale=1/Math.max(g.width,g.height),H=g.height*scale,sp=g.spine*scale,depth=2.5*scale;
 const innerG=folderGeometry(d,'inside');
 const grain=document.createElement('canvas');grain.width=grain.height=128;const ctx=grain.getContext('2d'),im=ctx.createImageData(128,128);let seed=193;for(let i=0;i<im.data.length;i+=4){seed=(seed*1664525+1013904223)>>>0;const x=100+(seed%56);im.data.set([x,x,x,255],i);}ctx.putImageData(im,0,0);
 const bump=new THREE.CanvasTexture(grain);bump.wrapS=bump.wrapT=THREE.RepeatWrapping;bump.repeat.set(18,18);
 const make=async id=>{
  const p=g.panels.find(p=>p.id===id),q=innerG.panels.find(p=>p.id===id),w=p.w*scale;
  const outside=await texture(THREE,d,'outside',assets,p),inside=await texture(THREE,d,'inside',assets,q);
  const surface=id==='spine'?d.surfaces.spine:d.surfaces.outside;
  const base=new THREE.MeshStandardMaterial({color:0x777477,roughness:.8}),mat=(map,s)=>new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,roughness:s.finish==='Gloss'?.24:.76,bumpMap:s.material==='Duraplast'?bump:null,bumpScale:s.material==='Duraplast'?.18*scale:0});
  const outer=mat(outside,surface),inner=mat(inside,d.surfaces.inside);
  const shape=new THREE.Shape();shape.moveTo(-w/2,-H/2);shape.lineTo(w/2,-H/2);shape.lineTo(w/2,H/2);shape.lineTo(-w/2,H/2);shape.closePath();
  const holes=d.components.filter(c=>c.type==='hole'&&c.panel===id&&c.x-c.d/2>=0&&c.x+c.d/2<=p.w&&c.y-c.d/2>=0&&c.y+c.d/2<=g.height);
  for(const h of holes){const path=new THREE.Path();path.absarc((h.x-p.w/2)*scale,(g.height/2-h.y)*scale,h.d/2*scale,0,2*Math.PI,true);shape.holes.push(path);}
  const mesh=new THREE.Group();
  const edge=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:32});
  // Caps are covered by independent front/back surface meshes; physical cutouts pass through all meshes.
  const invisible=new THREE.MeshBasicMaterial({visible:false});mesh.add(new THREE.Mesh(edge,[invisible,base]));
  const og=new THREE.ShapeGeometry(shape,32),ig=new THREE.ShapeGeometry(shape,32);uvMap(THREE,og,w,H);uvMap(THREE,ig,w,H,true);
  const om=new THREE.Mesh(og,outer),inn=new THREE.Mesh(ig,inner);om.position.z=depth+.00001;inn.position.z=-.00001;mesh.add(om,inn);
  for(const h of holes.filter(h=>h.eyelet!=='plain'&&h.rim>0)){
   const ring=new THREE.RingGeometry(h.d/2*scale,(h.d/2+h.rim)*scale,48),m=new THREE.MeshStandardMaterial({color:h.eyelet==='gold'?0xc2a35d:h.eyelet==='black'?0x202020:0xc8cbd0,metalness:.8,roughness:.28,side:THREE.DoubleSide});
   for(const z of [-.0005,depth+.0005]){const item=new THREE.Mesh(ring,m);item.position.set((h.x-p.w/2)*scale,(g.height/2-h.y)*scale,z);mesh.add(item);}
  }
  if(d.metalEdge&&id!=='spine'){const metal=new THREE.MeshStandardMaterial({color:0xbfc5cc,metalness:.85,roughness:.3});const len=Math.min(15*scale,w/4,H/4),th=1.2*scale;for(const sy of [-1,1]){const sx=id==='front'?1:-1;for(const [ww,hh,xx,yy] of [[len,th,sx*(w-len)/2,sy*(H-th)/2],[th,len,sx*(w-th)/2,sy*(H-len)/2]]){const corner=new THREE.Mesh(new THREE.BoxGeometry(ww,hh,depth+th),metal);corner.position.set(xx,yy,depth/2);mesh.add(corner);}}}
  // Transparent physical pocket plane with circular notch contour (unverified thickness).
  for(const c of d.components.filter(c=>c.type==='pocket'&&c.panel===id&&(c.face!=='inside'||d.innerPocketEnabled!==false))){
   const face=c.face,pg=face==='inside'?q:p,flip=face==='inside',x=(c.x-pg.x-pg.w/2)*scale,y=(g.height/2-c.y)*scale;
   const sh=new THREE.Shape(),edges=[['top',c.w,t=>[t,0]],['right',c.h,t=>[c.w,-t]],['bottom',c.w,t=>[c.w-t,-c.h]],['left',c.h,t=>[0,-c.h+t]]];
   sh.moveTo(0,0);
   for(const [side,len,point] of edges){
    let last=0;for(const n of c.notches.filter(n=>n.side===side).map(n=>({...n,center:(side==='left'||side==='bottom'?1-n.pos:n.pos)*len})).sort((a,b)=>a.center-b.center)){
     const r=n.d/2;if(n.center-r<last||n.center+r>len)continue;
     const a=point(n.center-r);sh.lineTo(...a);
     for(let j=1;j<=24;j++){const theta=Math.PI-j*Math.PI/24,t=n.center+r*Math.cos(theta),inward=r*Math.sin(theta),pos=point(t);if(side==='top')pos[1]-=inward;else if(side==='right')pos[0]-=inward;else if(side==='bottom')pos[1]+=inward;else pos[0]+=inward;sh.lineTo(...pos);}
     last=n.center+r;
    }sh.lineTo(...point(len));
   }sh.closePath();
   const pgm=new THREE.ShapeGeometry(sh,32);pgm.scale(flip?-scale:scale,scale,1);const pocket=new THREE.Mesh(pgm,new THREE.MeshPhysicalMaterial({color:0xe7f0ff,transparent:true,opacity:.24,roughness:.16,metalness:0,side:THREE.DoubleSide,depthWrite:false}));pocket.position.set(flip?-x:x,y,flip?-.0015:depth+.0015);mesh.add(pocket);
  }
  if(id==='spine'&&d.mechanism){const m=new THREE.MeshStandardMaterial({color:0xb8bcc3,metalness:.8,roughness:.24});const plate=new THREE.Mesh(new THREE.BoxGeometry(Math.min(w*.7,.04),H*.82,.005),m);plate.position.z=-.004;mesh.add(plate);for(const sign of [-1,1]){const r=new THREE.Mesh(new THREE.TorusGeometry(.014,.002,8,32),m);r.rotation.y=Math.PI/2;r.position.set(0,sign*H*.29,-.014);mesh.add(r);}}
  return {mesh,w};
 };
 try{
 const [back,spine,front]=await Promise.all(['back','spine','front'].map(make));group.add(spine.mesh);
 const angle=(180-d.open)/2*Math.PI/180;
 const left=new THREE.Group(),right=new THREE.Group();left.position.x=-sp/2;right.position.x=sp/2;group.add(left,right);
 left.add(back.mesh);back.mesh.position.x=-back.w/2;left.rotation.y=-angle;
 right.add(front.mesh);front.mesh.position.x=front.w/2;right.rotation.y=angle;
 // The scene stays business-geometry driven. Adopt Cycle 02.3's demand-based
 // scheduling and preserve orbit when the surrounding panel is rebuilt.
 const initialAz=d.angle*Math.PI/180;
 let az=viewState?.az??initialAz,el=viewState?.el??.35,zoom=viewState?.zoom??1,down=null,frame=0,disposed=false;
 group.updateMatrixWorld(true);
 const sphere=new THREE.Box3().setFromObject(group).getBoundingSphere(new THREE.Sphere());
 let lastW=0,lastH=0;
 const draw=()=>{frame=0;if(disposed||document.hidden||!canvas.isConnected)return;
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
  if(w!==lastW||h!==lastH){lastW=w;lastH=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  const vf=THREE.MathUtils.degToRad(camera.fov/2),hf=Math.atan(Math.tan(vf)*camera.aspect);
  const distance=Math.max(.2,sphere.radius/Math.sin(Math.min(vf,hf)))*1.12*zoom;
  camera.position.set(distance*Math.sin(az)*Math.cos(el),distance*Math.sin(el),distance*Math.cos(az)*Math.cos(el)).add(sphere.center);camera.lookAt(sphere.center);renderer.render(scene,camera);
 };
 const requestDraw=()=>{if(!disposed&&!frame&&!document.hidden)frame=requestAnimationFrame(draw);};
 const visibility=()=>{if(document.hidden){if(frame)cancelAnimationFrame(frame);frame=0;}else requestDraw();};
 const start=ev=>{down=[ev.clientX,ev.clientY];canvas.setPointerCapture(ev.pointerId);};
 const move=ev=>{if(!down)return;az+=(ev.clientX-down[0])*.012;el=Math.max(-1.2,Math.min(1.2,el+(ev.clientY-down[1])*.012));down=[ev.clientX,ev.clientY];requestDraw();};
 const stop=()=>down=null;
 const wheel=ev=>{ev.preventDefault();zoom=Math.max(.75,Math.min(2.5,zoom*Math.exp(ev.deltaY*.001)));requestDraw();};
 canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('wheel',wheel,{passive:false});
 const resize=new ResizeObserver(requestDraw);resize.observe(canvas);document.addEventListener('visibilitychange',visibility);draw();
 return {getView:()=>({az,el,zoom}),resetView(){az=initialAz;el=.35;zoom=1;requestDraw();},dispose(){
  disposed=true;if(frame)cancelAnimationFrame(frame);resize.disconnect();document.removeEventListener('visibilitychange',visibility);
  canvas.removeEventListener('pointerdown',start);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',stop);canvas.removeEventListener('pointercancel',stop);canvas.removeEventListener('wheel',wheel);
  const geometries=new Set(),materials=new Set(),textures=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of [].concat(o.material||[])){materials.add(m);if(m.map)textures.add(m.map);}});
  for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();bump.dispose();renderer.dispose();
 }};

 }catch(err){bump.dispose();renderer.dispose();throw err;}
}
