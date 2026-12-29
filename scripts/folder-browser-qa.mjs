/* Run against local static server: npm install --no-save --package-lock=false playwright@1.58.2
   npx playwright install chromium; node scripts/folder-browser-qa.mjs */
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:950},acceptDownloads:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.FOLDER_QA_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
 await page.locator('[data-choice=essential]').click();
 await page.locator('[data-action=entry-guest]').click();
 const railStyle=pg=>pg.locator('#app > .topbar').evaluate(el=>{const logo=el.querySelector('.sc-custom-logo img'),name=el.querySelector('.rail-studio-name'),footer=el.querySelector('.rail-footer'),nav=el.querySelector('.topnav button');return {background:getComputedStyle(el).backgroundImage,width:el.getBoundingClientRect().width,logoWidth:logo.getBoundingClientRect().width,nameAlign:getComputedStyle(name).textAlign,nameSize:getComputedStyle(name).fontSize,footer:getComputedStyle(footer).backgroundColor,navSize:getComputedStyle(nav).fontSize};});
 const masterRail=await railStyle(page);
 await page.getByRole('link',{name:'Customize Studio',exact:true}).click();
 assert.deepEqual(await railStyle(page),masterRail,'Pen sidebar must match home');
 await page.locator('#production-method').selectOption('Folder');
 await page.locator('[data-folder-workspace]').waitFor();
 const action=(k,v)=>page.locator('[data-folder-action="'+k+'"]'+(v?'[data-value="'+v+'"]':'')).first();
 const reveal=async loc=>{await loc.evaluate(el=>{for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;});return loc;};
 const click=async(k,v)=>{const loc=action(k,v);await reveal(loc);await loc.click();};
 const wait3D=()=>page.locator('[data-folder-canvas] p').filter({hasText:'Reference geometry'}).waitFor({timeout:45000});
 await mkdir('folder-qa',{recursive:true});
 assert.deepEqual(await railStyle(page),masterRail,'Folder sidebar must match home');
 assert.equal(await action('face','outside').getAttribute('aria-pressed'),'true','New folder starts on flat outside preview');
 await page.locator('[data-folder-canvas] svg').waitFor();
 assert.equal(await page.locator('.folder-views button').first().getAttribute('data-value'),'outside');
 assert.ok(await page.locator('[data-folder-dimensions] text').first().evaluate(el=>Number(getComputedStyle(el).fontWeight)>=700));
 const custom=action('template','custom');
 assert.ok(await custom.evaluate(el=>getComputedStyle(el).backgroundColor==='rgb(165, 18, 40)' && Number(getComputedStyle(el).fontWeight)>=700 && el.getBoundingClientRect().height>=48));
 await page.screenshot({path:'folder-qa/master-sidebar-default-2d.png',fullPage:true});
 await click('face','3d');await wait3D();
 for(const [id,width] of [['portfolio-19',485],['binder-35',540],['arch-96',650]]){
  await click('template',id);
  assert.match(await page.locator('[data-folder-dimension-summary]').innerText(),new RegExp('Board '+width+' ×'));
 }
 await wait3D();
 // Closed, partly open and flat poses must render for all reference hinge widths.
 await mkdir('folder-qa',{recursive:true});
 for(const id of ['portfolio-19','binder-35','arch-96']){
  await click('template',id);await wait3D();
  const seen=new Set();
  for(const open of [0,90,180]){
   const field=page.locator('[data-folder-field="open"]');await reveal(field);await field.fill(String(open));await field.press('Tab');await wait3D();
   const data=await page.locator('[data-folder-3d]').evaluate(c=>c.toDataURL('image/png'));seen.add(data);
   await page.screenshot({path:'folder-qa/cover-'+id+'-'+open+'.png'});
  }
  assert.equal(seen.size,3,'Different opening angles must draw different poses');
 }
 const openField=page.locator('[data-folder-field="open"]');await reveal(openField);await openField.fill('0');await openField.press('Tab');await wait3D();
 await page.locator('.folder-camera-details').evaluate(el=>el.open=false);
 const canvas=page.locator('[data-folder-3d]'),image0=await canvas.evaluate(c=>c.toDataURL('image/png'));
 const box=await canvas.boundingBox();assert.ok(box);
 await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5);
 await page.mouse.down();await page.mouse.move(box.x+box.width*.5+70,box.y+box.height*.5+35,{steps:12});await page.mouse.up();
 await page.waitForFunction(before=>document.querySelector('[data-folder-3d]').toDataURL('image/png')!==before,image0);
 await click('camera-reset');
 await page.waitForFunction(before=>document.querySelector('[data-folder-3d]').toDataURL('image/png')===before,image0);
 await page.locator('.folder-camera-details').evaluate(el=>el.open=false);
 await page.screenshot({path:'folder-qa/product-step1-lever.png',fullPage:true});
 for(const width of [1440,1024,768,375]){
  await page.setViewportSize({width,height:950});
  const size=await page.evaluate(()=>{
   const stage=document.querySelector('.folder-product-stage').getBoundingClientRect(),panel=document.querySelector('.folder-product-panel').getBoundingClientRect(),privacy=document.querySelector('#dhas-privacy')?.getBoundingClientRect(),next=document.querySelector('.folder-product-next button').getBoundingClientRect();
   const overlap=(a,b)=>a&&b&&Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top);
   return {w:innerWidth,scroll:document.documentElement.scrollWidth,stage:stage.width,panel:panel.right,toolbar:!!document.querySelector('.folder-tools'),privacyOverlap:!!overlap(privacy,next)};
  });
  assert.ok(size.scroll<=size.w+2&&size.stage>100&&size.panel<=size.w+2&&!size.toolbar&&!size.privacyOverlap,JSON.stringify(size));
  await page.screenshot({path:'folder-qa/product-step1-'+width+'.png',fullPage:true});
 }
 await page.setViewportSize({width:1440,height:950});
 await click('face','outside');await page.locator('[data-folder-canvas] svg').waitFor();
 const [cut]=await Promise.all([page.waitForEvent('download'),click('cut')]);
 await cut.saveAs('folder-qa/step1-dieline.svg');
 assert.match(await readFile('folder-qa/step1-dieline.svg','utf8'),/width="686mm"/);
 await click('template','portfolio-19');
 await click('step','1');await click('template','custom');
 assert.ok(await page.locator('[data-folder-field="front"]').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=16 && Number(getComputedStyle(el).fontWeight)>=700));
 await page.screenshot({path:'folder-qa/custom-size-selected.png',fullPage:true});await page.locator('[data-folder-field="front"]').fill('240');await page.locator('[data-folder-field="front"]').press('Tab');assert.equal(await page.locator('[data-folder-field="back"]').inputValue(),'240');
 const sync=page.locator('[data-folder-field="coverSync"]');await sync.uncheck();
 await page.locator('[data-folder-field="back"]').fill('255');await page.locator('[data-folder-field="back"]').press('Tab');
 assert.equal(await page.locator('[data-folder-field="front"]').inputValue(),'240');
 assert.match(await page.locator('[data-folder-dimension-summary]').innerText(),/Board 518 ×/);
 await page.locator('[data-folder-field="hinge"]').fill('60');await page.locator('[data-folder-field="hinge"]').press('Tab');
 assert.equal(await page.locator('[data-folder-field="hinge"]').inputValue(),'2');
 await sync.check();assert.equal(await page.locator('[data-folder-field="back"]').inputValue(),'240');
 assert.match(await page.locator('[data-folder-dimension-summary]').innerText(),/Board 503 ×/);

 await click('step','2');await click('material-card','Duraplast');await click('inner-pocket');assert.equal(await action('inner-pocket').getAttribute('aria-pressed'),'true');await click('inner-pocket');assert.equal(await action('inner-pocket').getAttribute('aria-pressed'),'false');await click('inner-pocket');assert.equal(await action('inner-pocket').getAttribute('aria-pressed'),'true');
 // Scroll the document, not the right-hand panel. The DHAS header, stepper and preview stay pinned.
 const state=()=>page.evaluate(()=>{
  const panel=document.querySelector('[data-folder-options]');
  const bounds=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
  return {inner:panel.scrollTop,max:document.scrollingElement.scrollHeight-innerHeight,stage:bounds('.folder-stage'),stepper:bounds('.folder-steps'),heading:bounds('.folder-heading'),page:scrollY};
 });
 await page.locator('[data-option-group=more-colours] summary').click();
 await page.locator('[data-option-group=pockets]').evaluate(el=>el.open=true);
 await page.locator('[data-option-group=holes]').evaluate(el=>el.open=true);
 await page.evaluate(()=>window.scrollTo(0,0));
 await wait3D();await page.screenshot({path:'folder-qa/options-scroll-top.png'});
 const before=await state();assert.ok(before.max>0);
 const panelBox=await page.locator('[data-folder-options]').boundingBox();
 await page.mouse.move(panelBox.x+30,Math.min(500,panelBox.y+100));await page.mouse.wheel(0,Math.min(180,Math.floor(before.max/3)));
 await page.waitForFunction(()=>scrollY>0);
 await page.waitForTimeout(300);
 const scrolled=await state();assert.ok(scrolled.page>0);assert.equal(scrolled.inner,0);
 for(const key of ['stage','stepper','heading'])for(let i=0;i<4;i++)assert.ok(Math.abs(scrolled[key][i]-before[key][i])<=2,key+' stays sticky during document scroll');
 await click('add-hole');assert.ok(await page.locator('[data-option-group=holes]').evaluate(el=>el.open));
 assert.ok((await state()).page>0,'Option edits must retain document scroll');
 await page.screenshot({path:'folder-qa/options-scroll-bottom.png'});
 await click('delete');
 // Gallery controls use the real 3D engine; closed, half-open and inside views are distinct.
 const frames=new Set();
 for(const [pose,open] of [['closed',0],['half',90],['inside',180]]){
  await click('camera-pose',pose);await wait3D();
  assert.equal(await page.locator('[data-folder-field=open]').inputValue(),String(open));
  frames.add(await page.locator('[data-folder-3d]').evaluate(c=>c.toDataURL()));
  await page.screenshot({path:'folder-qa/gallery-'+pose+'.png'});
 }
 assert.equal(frames.size,3);
 const spinBefore=await page.locator('[data-folder-3d]').evaluate(c=>c.toDataURL());
 await click('camera-spin');await page.waitForFunction(before=>document.querySelector('[data-folder-3d]').toDataURL()!==before,spinBefore);
 await click('face','inside');await page.locator('[data-folder-canvas] svg').waitFor();await page.screenshot({path:'folder-qa/gallery-inside-2d.png'});
 await click('face','label');await page.locator('[data-folder-canvas] svg').waitFor();
 await click('face','3d');await wait3D();
 await page.evaluate(()=>window.scrollTo(0,0));
 await click('colour','#77b8df');assert.ok(await page.locator('[data-option-group=more-colours]').evaluate(el=>el.open));
 await click('colour','#26345f');
 await click('step','3');await click('tool','Pocket');await click('add-pocket');
 await page.locator('[data-folder-field="obj.w"]').fill('95');await page.locator('[data-folder-field="obj.w"]').press('Tab');
 assert.equal(await page.locator('[data-folder-field="notch.0.d"]').inputValue(),'25');
 await click('tool','Hole & Eyelet');await click('add-hole');await click('tool','Material');await click('colour','#a32338');
 await click('face','inside');await click('colour','#ded9ce');await click('face','outside');
 await click('tool','Upload Artwork');
 const original=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="485mm" height="310mm" viewBox="0 0 485 310"><rect width="485" height="310" fill="#134d88"/><path d="M1 2L400 300" stroke="#ed9" stroke-width="3"/></svg>');
 await page.locator('[data-folder-file]').setInputFiles({name:'test.svg',mimeType:'image/svg+xml',buffer:original});
 await page.getByText('Original saved',{exact:false}).waitFor();
 await page.locator('input[type=number][data-folder-field="obj.opacity"]').fill('75');await page.locator('input[type=number][data-folder-field="obj.opacity"]').press('Tab');await click('zoom','25');await click('zoom-reset');
 await click('placement','fill');await page.locator('[data-folder-canvas] svg image').waitFor();
 const [orig]=await Promise.all([page.waitForEvent('download'),click('original')]);
 await mkdir('folder-qa',{recursive:true});await orig.saveAs('folder-qa/original.svg');assert.deepEqual(await readFile('folder-qa/original.svg'),original);
 await click('tool','Material');
 for(const width of [1440,1024,768,375]){
  await page.setViewportSize({width,height:950});
  const sizes=await page.evaluate(()=>({viewport:innerWidth,scroll:document.documentElement.scrollWidth,canvas:document.querySelector('.folder-canvas').getBoundingClientRect().width}));
  assert.ok(sizes.scroll<=sizes.viewport+2,JSON.stringify(sizes));assert.ok(sizes.canvas>100,JSON.stringify(sizes));
  await page.screenshot({path:'folder-qa/viewport-'+width+'.png',fullPage:true});
 }
 await page.setViewportSize({width:1440,height:950});await click('tool','Upload Artwork');await click('select');await page.screenshot({path:'folder-qa/artwork-properties.png',fullPage:true});
 for(const step of ['1','2','4']){await click('step',step);assert.deepEqual(await railStyle(page),masterRail);if(step==='1'){assert.equal(await action('face','outside').getAttribute('aria-pressed'),'true');await page.locator('[data-folder-canvas] svg').waitFor();}else await wait3D();await page.screenshot({path:'folder-qa/step-'+step+'.png',fullPage:true});}
 await click('step','4');for(const step of ['2','3','4']){
  await click('step',step);
  for(const width of [2048,1440,1024,768,375]){
   await page.setViewportSize({width,height:width===2048?1152:950});
   const layout=await page.evaluate(()=>{const main=document.querySelector('.folder-workspace').getBoundingClientRect(),stage=document.querySelector('.folder-stage').getBoundingClientRect(),panel=document.querySelector('.folder-product-panel').getBoundingClientRect(),foot=document.querySelector('.folder-panel-footer').getBoundingClientRect();return {w:innerWidth,scroll:document.documentElement.scrollWidth,main:main.bottom,stageWidth:stage.width,panelRight:panel.right,footerBottom:foot.bottom,stageRight:stage.right,panelLeft:panel.left};});
   assert.ok(layout.scroll<=layout.w+2&&layout.stageWidth>100&&layout.panelRight<=layout.w+2,JSON.stringify(layout));
   if(width>=1024){assert.ok(Math.abs(layout.stageRight-layout.panelLeft)<2&&layout.footerBottom<=950+(width===2048?202:0)+2,JSON.stringify(layout));}
  }
 }
 await page.setViewportSize({width:1440,height:950});
 const [zip]=await Promise.all([page.waitForEvent('download'),click('package')]);await zip.saveAs('folder-qa/prepress.zip');
 const zipBytes=await readFile('folder-qa/prepress.zip');assert.ok(zipBytes.includes(original));assert.ok(zipBytes.includes(Buffer.from('NOT PRESS READY')));
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-folder-workspace]').waitFor();await page.locator('#production-method').selectOption('Silkscreen');await page.locator('.order-product-page').waitFor();
 await page.locator('#production-method').selectOption('Sleeve');await page.locator('[data-sleeve-workspace]').waitFor();assert.deepEqual(await railStyle(page),masterRail,'Sleeve sidebar must match home');await page.locator('#production-method').selectOption('Silkscreen');await page.locator('.order-product-page').waitFor();
 assert.deepEqual(errors,[]);
 // Separate fresh, reference-sized specimen. Screenshots use real interactive controls,
 // without putting demonstration copy or hardware into the production defaults.
 const ref=await browser.newPage({viewport:{width:2048,height:1152},acceptDownloads:true});
 const refErrors=[];ref.on('pageerror',e=>refErrors.push(e.message));
 await ref.goto(process.env.FOLDER_QA_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
 await ref.locator('[data-choice=essential]').click();
 await ref.locator('[data-action=entry-guest]').click();
 await ref.getByRole('link',{name:'Customize Studio',exact:true}).click();
 await ref.locator('#production-method').selectOption('Folder');
 const act=(k,v)=>ref.locator('[data-folder-action="'+k+'"]'+(v?'[data-value="'+v+'"]':'')).first();
 const rc=async(k,v)=>{const loc=act(k,v);await reveal(loc);await loc.click();};
 const ready=()=>ref.locator('[data-folder-canvas] p').filter({hasText:'Reference geometry'}).waitFor({timeout:45000});
 await rc('template','arch-96');await ref.locator('[data-folder-canvas] svg').waitFor();
 await ref.screenshot({path:'folder-qa/reference-01-product.png'});
 await rc('step','2');await rc('material-card','PP');
 await ref.locator('[data-folder-field="metalEdge"]').check();
 await ref.locator('[data-folder-field="mechanism"]').check();
 await ref.locator('[data-option-group=holes] summary').click();await rc('add-hole');
 await ready();await ref.locator('.folder-material-details').evaluate(el=>el.open=false);
 await ref.screenshot({path:'folder-qa/reference-02-material.png'});
 await rc('step','3');
 const sample=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="140mm" height="100mm" viewBox="0 0 140 100"><text x="70" y="40" fill="white" font-family="Arial" font-weight="bold" font-size="15" text-anchor="middle">ANNUAL</text><text x="70" y="57" fill="white" font-family="Arial" font-weight="bold" font-size="15" text-anchor="middle">REPORT 2026</text></svg>');
 await ref.locator('[data-folder-file]').setInputFiles({name:'QA-sample.svg',mimeType:'image/svg+xml',buffer:sample});
 await ref.getByText('Original saved',{exact:false}).waitFor();
 await ref.locator('[data-folder-field="obj.x"]').fill('420');await ref.locator('[data-folder-field="obj.x"]').press('Tab');
 await ref.locator('[data-folder-field="obj.y"]').fill('100');await ref.locator('[data-folder-field="obj.y"]').press('Tab');
 await ref.locator('[data-folder-canvas] svg image').waitFor();
 await ref.screenshot({path:'folder-qa/reference-03-artwork.png'});
 await rc('step','4');await ready();await ref.screenshot({path:'folder-qa/reference-04-review.png'});
 // Phase 02: all enabled accessories, true inside/outside proof, label and opened mesh.
 await rc('step','2');await rc('inner-pocket');assert.equal(await act('inner-pocket').getAttribute('aria-pressed'),'true');
 await rc('face','inside');await ref.locator('[data-folder-canvas] svg').waitFor();
 const component=(name)=>ref.locator('[data-folder-canvas] [data-folder-component="'+name+'"]');
 assert.equal(await component('metal-edge').count(),8);assert.equal(await component('mechanism').count(),1);
 assert.equal(await component('pocket').count(),1);assert.equal(await component('eyelet').count(),1);
 assert.equal(await ref.locator('[data-folder-canvas] [data-folder-weld]').count(),3);
 await ref.screenshot({path:'folder-qa/component-inside-2d.png'});
 await rc('step','3');await rc('tool','Spine Label');await ref.locator('[data-folder-field="label.enabled"]').check();
 await ref.locator('[data-folder-field="labelText"]').fill('REFERENCE 2026');await ref.locator('[data-folder-field="labelText"]').press('Tab');
 const labelFit=await ref.locator('[data-folder-canvas] svg').evaluate(el=>{const a=el.getBoundingClientRect(),b=el.parentElement.getBoundingClientRect();return {h:a.height,bh:b.height,top:a.top,btop:b.top,bottom:a.bottom,bbottom:b.bottom};});
 assert.ok(labelFit.h<=labelFit.bh+1&&labelFit.top>=labelFit.btop-1&&labelFit.bottom<=labelFit.bbottom+1,JSON.stringify(labelFit));
 assert.match(await ref.locator('[data-folder-canvas] svg').innerHTML(),/rotate\(-90\)/);
 await ref.screenshot({path:'folder-qa/component-label-2d.png'});
 await rc('face','outside');await component('spine-label').waitFor();assert.match(await component('spine-label').textContent(),/REFERENCE 2026/);
 await ref.screenshot({path:'folder-qa/component-outside-2d.png'});
 await rc('face','3d');await ready();
 const adjust=async(key,v)=>{let loc=ref.locator('[data-folder-field="'+key+'"]');await reveal(loc);await loc.fill(String(v));await loc.press('Tab');await ready();};
 const snap=async name=>{await ref.locator('.folder-camera-details').evaluate(el=>el.open=false);await ref.screenshot({path:'folder-qa/'+name+'.png'});};
 await adjust('open',180);await adjust('angle',145);await snap('component-open-inside-3d');
 await adjust('open',90);await snap('component-half-open-3d');
 await adjust('open',0);await adjust('angle',35);await snap('component-closed-outside-3d');
 assert.deepEqual(refErrors,[]);await ref.close();
 const horsePage=await browser.newPage({viewport:{width:1366,height:850}});
 horsePage.on('pageerror',err=>refErrors.push(err.message));
 await horsePage.goto(new URL('horse.html',process.env.FOLDER_QA_URL||'http://127.0.0.1:8765/').href);
 for(const i of [0,1,2,3,0]){
  await horsePage.locator('button').nth(i).click();
  await horsePage.locator(i<2?'main svg':'main canvas').waitFor();
  await horsePage.locator('button:enabled').first().waitFor();
  assert.ok(!(await horsePage.locator('p').innerText()).includes('ไม่สำเร็จ'));
  if(i>=2)assert.ok(await horsePage.locator('canvas').evaluate(c=>c.toDataURL().length>10000));
  await horsePage.screenshot({path:'folder-qa/horse-'+i+'.png'});
 }
 assert.deepEqual(refErrors,[]);await horsePage.close();
 console.log('Folder browser smoke: four viewports, material, notch, hole, byte-identical download, ZIP, reload, sleeve and pen switch.');
}finally{await browser.close();}
