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
 await page.getByRole('link',{name:'Customize Studio',exact:true}).click();
 await page.locator('#production-method').selectOption('Folder');
 await page.locator('[data-folder-workspace]').waitFor();
 const action=(k,v)=>page.locator('[data-folder-action="'+k+'"]'+(v?'[data-value="'+v+'"]':'')).first();
 await action('step','1').click();await action('template','custom').click();await page.locator('[data-folder-field="front"]').fill('240');await page.locator('[data-folder-field="front"]').press('Tab');assert.equal(await page.locator('[data-folder-field="back"]').inputValue(),'240');
 await action('step','2').click();await action('material-card','Duraplast').click();await action('inner-pocket').click();assert.equal(await action('inner-pocket').getAttribute('aria-pressed'),'true');await action('inner-pocket').click();assert.equal(await action('inner-pocket').getAttribute('aria-pressed'),'false');await action('inner-pocket').click();assert.equal(await action('inner-pocket').getAttribute('aria-pressed'),'true');
 await action('step','3').click();await action('tool','Pocket').click();await action('add-pocket').click();
 await page.locator('[data-folder-field="obj.w"]').fill('95');await page.locator('[data-folder-field="obj.w"]').press('Tab');
 assert.equal(await page.locator('[data-folder-field="notch.0.d"]').inputValue(),'25');
 await action('tool','Hole & Eyelet').click();await action('add-hole').click();await action('tool','Material').click();await action('colour','#a32338').click();
 await action('face','inside').click();await action('colour','#ded9ce').click();await action('face','outside').click();
 await action('tool','Upload Artwork').click();
 const original=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="485mm" height="310mm" viewBox="0 0 485 310"><rect width="485" height="310" fill="#134d88"/><path d="M1 2L400 300" stroke="#ed9" stroke-width="3"/></svg>');
 await page.locator('[data-folder-file]').setInputFiles({name:'test.svg',mimeType:'image/svg+xml',buffer:original});
 await page.getByText('Original saved',{exact:false}).waitFor();
 await page.locator('[data-folder-field="obj.opacity"]').fill('75');await page.locator('[data-folder-field="obj.opacity"]').press('Tab');await action('zoom','25').click();await action('zoom-reset').click();
 await action('placement','fill').click();await page.locator('[data-folder-canvas] svg image').waitFor();
 const [orig]=await Promise.all([page.waitForEvent('download'),action('original').click()]);
 await mkdir('folder-qa',{recursive:true});await orig.saveAs('folder-qa/original.svg');assert.deepEqual(await readFile('folder-qa/original.svg'),original);
 await action('tool','Material').click();
 for(const width of [1440,1024,768,375]){
  await page.setViewportSize({width,height:950});
  const sizes=await page.evaluate(()=>({viewport:innerWidth,scroll:document.documentElement.scrollWidth,canvas:document.querySelector('.folder-canvas').getBoundingClientRect().width}));
  assert.ok(sizes.scroll<=sizes.viewport+2,JSON.stringify(sizes));assert.ok(sizes.canvas>100,JSON.stringify(sizes));
  await page.screenshot({path:'folder-qa/viewport-'+width+'.png',fullPage:true});
 }
 await page.setViewportSize({width:1440,height:950});await action('tool','Upload Artwork').click();await page.screenshot({path:'folder-qa/artwork-properties.png',fullPage:true});
 for(const step of ['1','2','4']){await action('step',step).click();await page.screenshot({path:'folder-qa/step-'+step+'.png',fullPage:true});}
 await action('step','4').click();const [zip]=await Promise.all([page.waitForEvent('download'),action('package').click()]);await zip.saveAs('folder-qa/prepress.zip');
 const zipBytes=await readFile('folder-qa/prepress.zip');assert.ok(zipBytes.includes(original));assert.ok(zipBytes.includes(Buffer.from('NOT PRESS READY')));
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-folder-workspace]').waitFor();await page.locator('#production-method').selectOption('Silkscreen');await page.locator('.order-product-page').waitFor();
 await page.locator('#production-method').selectOption('Sleeve');await page.locator('[data-sleeve-workspace]').waitFor();await page.locator('#production-method').selectOption('Silkscreen');await page.locator('.order-product-page').waitFor();
 assert.deepEqual(errors,[]);
 console.log('Folder browser smoke: four viewports, material, notch, hole, byte-identical download, ZIP, reload, sleeve and pen switch.');
}finally{await browser.close();}
