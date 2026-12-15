const moduleUrl='https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
const defaultView={azimuth:-.62,elevation:.46,zoom:1};
const views={
  angle:defaultView,
  front:{azimuth:0,elevation:0,zoom:1},
  top:{azimuth:0,elevation:Math.PI/2-.001,zoom:1},
  end:{azimuth:-Math.PI/2,elevation:0,zoom:1},
};

export function sleeveView(name){return {...(views[name]||defaultView)};}

export async function createSleevePreview(output){
  const THREE=await import(moduleUrl);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
  renderer.setSize(output.width,output.height,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.13;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;

  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera();
  scene.add(new THREE.HemisphereLight(0xf8fbff,0xa59f91,1.65));
  const key=new THREE.DirectionalLight(0xfff3e6,2.35);
  key.position.set(-2,3,2.1);
  key.castShadow=true;
  key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{left:-1.2,right:1.2,top:1.2,bottom:-1.2,near:.5,far:7});
  key.shadow.normalBias=.008;
  key.shadow.bias=-.0004;
  scene.add(key);
  const rim=new THREE.DirectionalLight(0xe4edff,1.15);
  rim.position.set(1.3,1.7,-2.5);
  scene.add(rim);

  const floorMaterial=new THREE.ShadowMaterial({color:0x233144,opacity:.23});
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(12,12),floorMaterial);
  floor.rotation.x=-Math.PI/2;
  floor.receiveShadow=true;
  scene.add(floor);
  const shadowCanvas=document.createElement('canvas');
  shadowCanvas.width=shadowCanvas.height=128;
  const shadowContext=shadowCanvas.getContext('2d');
  const gradient=shadowContext.createRadialGradient(64,64,13,64,64,63);
  gradient.addColorStop(0,'rgba(21,34,53,.40)');
  gradient.addColorStop(.56,'rgba(21,34,53,.19)');
  gradient.addColorStop(1,'rgba(21,34,53,0)');
  shadowContext.fillStyle=gradient;
  shadowContext.fillRect(0,0,128,128);
  const shadowMaterial=new THREE.MeshBasicMaterial({transparent:true,map:new THREE.CanvasTexture(shadowCanvas),depthWrite:false});
  const contact=new THREE.Mesh(new THREE.PlaneGeometry(1,1),shadowMaterial);
  contact.rotation.x=-Math.PI/2;
  scene.add(contact);

  const grainCanvas=document.createElement('canvas');
  grainCanvas.width=grainCanvas.height=128;
  const grainContext=grainCanvas.getContext('2d');
  const grain=grainContext.createImageData(128,128);
  let seed=121079;
  for(let index=0;index<grain.data.length;index+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const value=92+(seed>>>25);
    grain.data.set([value,value,value,255],index);
  }
  grainContext.putImageData(grain,0,0);
  const grainMap=new THREE.CanvasTexture(grainCanvas);
  grainMap.wrapS=grainMap.wrapT=THREE.RepeatWrapping;
  grainMap.repeat.set(4,3);
  let box,dimensions;
  const ctx=output.getContext('2d');
  const textureFrom=canvas=>{
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    return map;
  };
  function removeBox(){
    if(!box)return;
    scene.remove(box);
    box.geometry.dispose();
    for(const material of box.material){material.map?.dispose();material.dispose();}
    box=null;
  }
  function panelCanvas(artwork,g,panel,rotate,base){
    const canvas=document.createElement('canvas');
    canvas.width=1024;
    canvas.height=Math.max(8,Math.round(canvas.width*(panel?.h||g.width)/g.length));
    canvas.height=Math.min(canvas.height,1024);
    const context=canvas.getContext('2d');
    context.fillStyle=base;
    context.fillRect(0,0,canvas.width,canvas.height);
    if(panel){
      const scaleX=artwork.naturalWidth/g.canvasWidth,scaleY=artwork.naturalHeight/g.canvasHeight;
      if(rotate){context.translate(canvas.width,canvas.height);context.rotate(Math.PI);}
      context.drawImage(artwork,g.bleed*scaleX,(g.bleed+panel.y)*scaleY,g.length*scaleX,panel.h*scaleY,0,0,canvas.width,canvas.height);
    }
    return canvas;
  }
  function endCanvas(g,base,paper){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
    const c=canvas.getContext('2d');
    c.fillStyle=base;c.fillRect(0,0,512,512);
    const edgeX=Math.min(72,Math.max(5,300/g.width)),edgeY=Math.min(72,Math.max(5,300/g.height));
    c.fillStyle='#a69e90';c.fillRect(edgeX,edgeY,512-2*edgeX,512-2*edgeY);
    const face=c.createLinearGradient(0,0,30,512);
    face.addColorStop(0,'#b9b2a5');face.addColorStop(.15,paper);face.addColorStop(1,paper);
    c.fillStyle=face;c.fillRect(edgeX*1.65,edgeY*1.65,512-3.3*edgeX,512-3.3*edgeY);
    c.fillStyle='rgba(47,40,32,.17)';c.fillRect(edgeX*1.65,512-edgeY*2.55,512-3.3*edgeX,edgeY*.9);
    return canvas;
  }
  function update(artwork,g,spec,base){
    removeBox();
    const longest=Math.max(g.length,g.width,g.height);
    const length=g.length/longest,width=g.width/longest,height=g.height/longest;
    dimensions={length,width,height};
    const paper=spec.stock==='กระดาษคราฟต์'?'#ba9262':spec.stock==='กระดาษรีไซเคิล'?'#c7bca9':'#eee8dc';
    const hasCoating=spec.texture==='เรียบเงา',textured=['ลายผิว','ไม่เคลือบ'].includes(spec.texture);
    const panels=Object.fromEntries(g.panels.map(panel=>[panel.id,panel]));
    const material=(canvas,end=false)=>new THREE.MeshPhysicalMaterial({
      map:textureFrom(canvas),
      roughness:end ? .88 : hasCoating ? .32 : .71,
      clearcoat:end ? 0 : hasCoating ? .30 : .035,
      clearcoatRoughness:.34,
      bumpMap:grainMap,
      bumpScale:textured ? .003 : .0009,
    });
    box=new THREE.Mesh(new THREE.BoxGeometry(length,height,width),[
      material(endCanvas(g,base,paper),true),material(endCanvas(g,base,paper),true),
      material(panelCanvas(artwork,g,panels.front,false,base)),
      material(panelCanvas(artwork,g,panels.back,false,paper)),
      material(panelCanvas(artwork,g,panels['side-b'],false,base)),
      material(panelCanvas(artwork,g,panels['side-a'],true,base)),
    ]);
    box.castShadow=true;box.receiveShadow=true;
    scene.add(box);
    floor.position.y=-height/2-.003;
    contact.position.y=floor.position.y+.001;
    contact.scale.set(length*1.33+.1,width*1.66+.08,1);
  }
  function draw(view){
    if(!box)return;
    const {length,width,height}=dimensions;
    const {azimuth,elevation,zoom}=view;
    const cosine=Math.cos(elevation);
    camera.position.set(Math.sin(azimuth)*cosine*3,Math.sin(elevation)*3,Math.cos(azimuth)*cosine*3);
    camera.lookAt(0,-height*.09,0);
    const aspect=output.width/output.height;
    const projectedWidth=Math.abs(length*Math.cos(azimuth))+Math.abs(width*Math.sin(azimuth));
    const projectedHeight=height*Math.abs(cosine)+Math.abs(Math.sin(elevation))*(length*Math.abs(Math.sin(azimuth))+width*Math.abs(Math.cos(azimuth)));
    const frame=Math.max(projectedWidth/1.48,projectedHeight/(1.45/aspect),.16)/zoom;
    Object.assign(camera,{left:-frame*aspect/1.6,right:frame*aspect/1.6,top:frame/1.6,bottom:-frame/1.6,near:.05,far:20});
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    const background=ctx.createRadialGradient(output.width*.43,output.height*.31,40,output.width*.48,output.height*.54,output.width*.68);
    background.addColorStop(0,'#ffffff');background.addColorStop(.65,'#edf1f5');background.addColorStop(1,'#dce4eb');
    ctx.fillStyle=background;
    ctx.fillRect(0,0,output.width,output.height);
    ctx.drawImage(renderer.domElement,0,0);
  }
  function dispose(){
    removeBox();
    floor.geometry.dispose();floorMaterial.dispose();
    contact.geometry.dispose();shadowMaterial.map.dispose();shadowMaterial.dispose();
    grainMap.dispose();key.shadow.dispose();renderer.dispose();renderer.forceContextLoss();
  }
  return {update,draw,dispose};
}
