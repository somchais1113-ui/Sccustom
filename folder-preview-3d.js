import {folderGeometry} from './folder-geometry.js';
import {folderSvg} from './folder-export.js';
const url='https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
async function texture(THREE,d,face,assets,panel){
 const g=folderGeometry(d,face),svg=folderSvg(d,face,assets,'proof').replace(/width="[^"]+mm" height="[^"]+mm" viewBox="[^"]+"/,`width="${Math.max(1,Math.round(panel.w*3))}" height="${Math.round(g.height*3)}" viewBox="${panel.x} 0 ${panel.w} ${g.height}"`);
 const src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error('Artwork texture unavailable'));i.src=src;});const t=new THREE.Texture(img);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;}finally{URL.revokeObjectURL(src);}
}
export async function createFolder3D(canvas,d,assets){
 const THREE=await import(url),g=folderGeometry(d),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.01,100);
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.setClearColor(0xe9ecf1);scene.add(new THREE.HemisphereLight(0xffffff,0x667080,2));
 const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(2,3,4);scene.add(light);const rim=new THREE.DirectionalLight(0xe3efff,1);rim.position.set(-3,2,-2);scene.add(rim);
 const group=new THREE.Group();scene.add(group);const scale=1/Math.max(g.width,g.height),H=g.height*scale,sp=g.spine*scale,depth=.012;
 const innerG=folderGeometry(d,'inside');
 const make=async id=>{
  const p=g.panels.find(p=>p.id===id),q=innerG.panels.find(p=>p.id===id),w=p.w*scale;
  const outside=await texture(THREE,d,'outside',assets,p),inside=await texture(THREE,d,'inside',assets,q);
  const base=new THREE.MeshStandardMaterial({color:0x6f6f71,roughness:.8}),outer=new THREE.MeshStandardMaterial({map:outside,roughness:d.surfaces.outside.finish==='Gloss'?.24:.76}),inner=new THREE.MeshStandardMaterial({map:inside,roughness:.8});
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,H,depth),[base,base,base,base,outer,inner]);return {mesh,w};
 };
 try{
 const [back,spine,front]=await Promise.all(['back','spine','front'].map(make));group.add(spine.mesh);
 const angle=(180-d.open)/2*Math.PI/180;
 const left=new THREE.Group(),right=new THREE.Group();left.position.x=-sp/2;right.position.x=sp/2;group.add(left,right);
 left.add(back.mesh);back.mesh.position.x=-back.w/2;left.rotation.y=angle;
 right.add(front.mesh);front.mesh.position.x=front.w/2;right.rotation.y=-angle;
 let az=d.angle*Math.PI/180,el=.35,down=null;
 const draw=()=>{const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();camera.position.set(2.1*Math.sin(az)*Math.cos(el),2.1*Math.sin(el),2.1*Math.cos(az)*Math.cos(el));camera.lookAt(0,0,0);renderer.render(scene,camera);};
 const start=ev=>{down=[ev.clientX,ev.clientY];canvas.setPointerCapture(ev.pointerId);};const move=ev=>{if(!down)return;az+=(ev.clientX-down[0])*.012;el=Math.max(-1.2,Math.min(1.2,el+(ev.clientY-down[1])*.012));down=[ev.clientX,ev.clientY];draw();};const stop=()=>down=null;
 canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);const resize=new ResizeObserver(draw);resize.observe(canvas);draw();
 return {dispose(){resize.disconnect();canvas.removeEventListener('pointerdown',start);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',stop);canvas.removeEventListener('pointercancel',stop);scene.traverse(o=>{o.geometry?.dispose();for(const m of [].concat(o.material||[])){m.map?.dispose();m.dispose();}});renderer.dispose();}};
 }catch(err){renderer.dispose();throw err;}
}
