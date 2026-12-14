import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

test('configured logo is selected for both A4 documents without affecting the uploaded artwork', async t => {
  const dir=await mkdtemp(join(tmpdir(),'sccustom-managed-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const root=fileURLToPath(new URL('../',import.meta.url));
  for(const n of ['package.json','app.js','artwork-email.js','converter-ui.js','file-converter.js','data.js','brand-logos.js','config','vector.js','exporter.js','text-outline.js','drive-sync.js','print-layout.js','compose-ui.js','studio-status.js','scale-tools.js','profile-auth.js','team-tracker.js','i18n.js','draft-proof.js','artwork-sheet.js','export-audit.js','sticker-photo.js']){
    await cp(join(root,n),join(dir,n),{recursive:true});
  }
  const config=join(dir,'config','brand-logos.js');
  await writeFile(config, "export const BRAND_LOGO_FILES = {elfen:'assets/brand-logos/test.svg',quantum:'assets/brand-logos/test-quantum.svg',elephant:'assets/brand-logos/missing.png'};");
  const {newJob}=await import(pathToFileURL(join(dir,'data.js')));
  const j={...newJob(),brandId:'custom',customBrandLogo:'data:image/png;base64,LEGACY_TEST',customer:'Customer Test'};
  j.logo={sourceType:'svg',name:'logo.svg',vector:true,palette:['#000000'],aspect:4,viewBox:'0 0 8 2',markup:'<path fill="#000000" d="M1 0 L8 0 L1 2Z"/>'};
  const artworkBefore=JSON.stringify(j.logo);
  const listeners={};
  const app={innerHTML:'',addEventListener(type,callback){listeners[type]=callback;}};
  let saved=JSON.stringify({jobs:[j],jobIndex:0});
  globalThis.localStorage={getItem:k=>k==='sccustom-artwork-studio-v1'?saved:null,setItem(k,v){if(k==='sccustom-artwork-studio-v1')saved=v;}};
  let focusedId='';
  const currentPicker={focus(){focusedId='template-brand';}};
  globalThis.document={baseURI:'https://example.github.io/Sccustom/',querySelector:sel=>sel==='#app'?app:sel==='#template-brand'?currentPicker:null,querySelectorAll:()=>[]};
  globalThis.Image=class {
    set src(url){
      this.naturalWidth=this.naturalHeight=/\/test(?:-quantum)?\.svg$/.test(url)?50:0;
      queueMicrotask(()=>this.naturalWidth?this.onload():this.onerror());
    }
  };
  const printButton={addEventListener(){}};
  const status={};
  const logo={complete:true,naturalWidth:50,addEventListener(){}};
  let html='';
  globalThis.window={open:()=>({document:{open(){},write(s){html=s;},close(){},querySelector(){return logo;},getElementById:id=>id==='proof-print'?printButton:status},focus(){}})};
  await import(pathToFileURL(join(dir,'app.js')));
  // Early workflow steps must no longer render the duplicate export template.
  assert.doesNotMatch(app.innerHTML,/class="template-preview panel"/);
  await listeners.click({preventDefault(){},target:{closest:()=>({dataset:{action:'goto-step',step:'4'}})}});
  assert.match(app.innerHTML,/งานเดิมใช้โลโก้หัวเอกสารที่อัปโหลดเอง/);
  assert.match(app.innerHTML,/เปิดไฟล์โลโก้ไม่ได้/);
  assert.match(app.innerHTML,/data-action="proof" disabled/);

  const change=async (value,disabled=false)=>{
    const target={matches:s=>s==='[data-brand]',value,disabled};
    document.activeElement=target;
    await listeners.change({target});
  };
  await change('elephant');
  assert.equal(JSON.parse(saved).jobs[0].brandId,'custom');
  assert.match(app.innerHTML,/<option value="elfen">Elfen<\/option>/);
  assert.match(app.innerHTML,/<option value="elephant" disabled>/);
  assert.match(app.innerHTML,/<option value="" disabled selected>/);
  assert.ok(app.innerHTML.indexOf('class="workflow-brand-first')<app.innerHTML.indexOf('class="workflow-tabs"'));

  for(const [id, name, asset] of [['elfen','Elfen','test.svg'],['quantum','Quantum','test-quantum.svg']]){
    await change(id);
    assert.equal(focusedId,'template-brand');
    assert.equal(JSON.parse(saved).jobs[0].brandId,id);
    assert.equal(JSON.stringify(JSON.parse(saved).jobs[0].logo),artworkBefore);
    assert.ok(app.innerHTML.includes(`<option value="${id}" selected>${name}</option>`));
    const expectedUrl=`https://example.github.io/Sccustom/assets/brand-logos/${asset}`;
    assert.match(app.innerHTML,/<div class="brand-first-selected">/);
    assert.ok(app.innerHTML.includes(`<img src="${expectedUrl}" alt=""><span>${name}</span>`));
    assert.ok(app.innerHTML.includes(`<div class="review-sheet-head"><div><img alt="" src="${expectedUrl}">`));
    assert.doesNotMatch(app.innerHTML,/data-action="proof" disabled/);
    for(const action of ['proof','prod-pdf']){
      await listeners.click({preventDefault(){},target:{closest:()=>({dataset:{action}})}});
      assert.ok(html.includes(`<img src="${expectedUrl}"`));
      assert.match(html,/Customer Test/);
      assert.doesNotMatch(html,/LEGACY_TEST/);
      assert.equal(printButton.disabled,false);
    }
  }
  // Label handling is job-specific, saved, and shown in the actual proof document.
  await listeners.click({preventDefault(){},target:{closest:()=>({dataset:{action:'goto-step',step:'1'}})}});
  assert.match(app.innerHTML,/data-sticker-handling/);
  assert.match(app.innerHTML,/ลอกสติ๊กเกอร์/);
  // Model browser Canvas while the shared pure pixel-clone logic is independently tested.
  globalThis.Image=class {
    set src(url){this.naturalWidth=970;this.naturalHeight=151;queueMicrotask(()=>this.onload());}
  };
  document.createElement=type=>{
    assert.equal(type,'canvas');
    return {width:0,height:0,getContext:()=>({drawImage(){},getImageData:()=>({data:new Uint8ClampedArray(970*151*4)}),putImageData(){}}),
      toDataURL:()=> 'data:image/png;base64,CLONEPREVIEW'};
  };
  const chooseSticker=async value=>{
    await listeners.change({target:{matches:sel=>sel==='[data-sticker-handling]',value}});
    assert.equal(JSON.parse(saved).jobs[0].stickerHandling,value);
    await new Promise(resolve=>setTimeout(resolve,0));
  };
  await chooseSticker('remove');
  await listeners.click({preventDefault(){},target:{closest:()=>({dataset:{action:'goto-step',step:'2'}})}});
  assert.match(app.innerHTML,/data:image\/png;base64,CLONEPREVIEW/);
  assert.match(app.innerHTML,/ภาพจำลองลอกสติ๊กเกอร์/);
  await listeners.click({preventDefault(){},target:{closest:()=>({dataset:{action:'goto-step',step:'3'}})}});
  assert.match(app.innerHTML,/data:image\/png;base64,CLONEPREVIEW/);
  await listeners.click({preventDefault(){},target:{closest:()=>({dataset:{action:'goto-step',step:'4'}})}});
  assert.match(app.innerHTML,/data:image\/png;base64,CLONEPREVIEW/);
  for(const action of ['proof','prod-pdf']){
    await listeners.click({preventDefault(){},target:{closest:()=>({dataset:{action}})}});
    assert.match(html,/data:image\/png;base64,CLONEPREVIEW/);
    assert.match(html,/ภาพจำลองลอกสติ๊กเกอร์/);
  }
  await listeners.click({preventDefault(){},target:{closest:()=>({dataset:{action:'goto-step',step:'1'}})}});
  await chooseSticker('keep');
  await listeners.click({preventDefault(){},target:{closest:()=>({dataset:{action:'goto-step',step:'4'}})}});
  await listeners.click({preventDefault(){},target:{closest:()=>({dataset:{action:'proof'}})}});
  assert.match(html,/ไม่ลอกสติ๊กเกอร์/);
  assert.doesNotMatch(html,/CLONEPREVIEW/);
  assert.match(html,/assets\/pen-sky.webp/);
  assert.equal(JSON.parse(saved).jobs[0].ackNotes,false);

  // Click and drag/drop use the same existing validated local upload path.
  await listeners.click({preventDefault(){},target:{closest:()=>({dataset:{action:'goto-step',step:'3'}})}});
  assert.match(app.innerHTML,/data-logo-drop/);
  assert.match(app.innerHTML,/data-logo-drop-overlay/);
  assert.match(app.innerHTML,/ลากไฟล์โลโก้มาวาง|เปลี่ยนไฟล์โลโก้/);
  const messages=[];globalThis.alert=message=>messages.push(message);
  globalThis.FileReader=class {readAsDataURL(){this.result='data:image/png;base64,AAAA';queueMicrotask(()=>this.onload());}};
  globalThis.Image=class {set src(value){this.naturalWidth=100;this.naturalHeight=25;queueMicrotask(()=>this.onload());}};
  let prevented=false;
  const drop=async files=>listeners.drop({preventDefault(){prevented=true;},dataTransfer:{types:['Files'],files}});
  const raster={name:'dropped-logo.png',size:100,type:'image/png'};
  await drop([{...raster,name:'invalid.exe',type:'application/octet-stream'}]);
  assert.equal(JSON.stringify(JSON.parse(saved).jobs[0].logo),artworkBefore);
  await drop([raster,raster]);assert.match(messages.at(-1),/ครั้งละ 1/);
  await drop([raster]);assert.equal(prevented,true);
  assert.equal(JSON.parse(saved).jobs[0].logo.name,'dropped-logo.png');
  assert.equal(JSON.parse(saved).jobs[0].logo.vector,false);
  await listeners.change({target:{matches:sel=>sel==='#logo-file',files:[{...raster,name:'picker-logo.png'}],value:'test'}});
  assert.equal(JSON.parse(saved).jobs[0].logo.name,'picker-logo.png');
  assert.match(app.innerHTML,/picker-logo.png/);

});



