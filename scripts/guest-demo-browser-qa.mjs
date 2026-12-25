import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {newJob} from '../data.js';

const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:950}});
 const job=newJob();job.id='ART-REAL-SENTINEL';job.customer='PRIVATE JOB SENTINEL';
 const saved=JSON.stringify({jobs:[job],jobIndex:0,addedDepartments:[]});
 const catalog=JSON.stringify([{id:'PRIVATE-CATALOG-SENTINEL',brand:'Quantum',model:'PRIVATE',name:'PRIVATE CATALOG SENTINEL',variants:[{id:'a',name:'private',photo:'assets/pen-sky.webp'}]}]);
 await page.addInitScript(({saved,catalog})=>{
   if(!localStorage.getItem('sccustom-artwork-studio-v1'))localStorage.setItem('sccustom-artwork-studio-v1',saved);
   if(!localStorage.getItem('sccustom-product-masters-v2'))localStorage.setItem('sccustom-product-masters-v2',catalog);
 },{saved,catalog});
 const requests=[];
 page.on('request',r=>{if(/script\.google\.com\/macros|googleapis\.com\/drive/.test(r.url()))requests.push(r.url())});
 await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
 await page.locator('[data-choice=essential]').click();
 await page.getByRole('button',{name:'Guest (Admin-Demo)',exact:true}).click();
 await page.locator('[data-design-tools]').waitFor();
 for(const view of ['dashboard','library','reports','admin-demo'])assert.ok(await page.locator('[data-view="'+view+'"]').count(),view);
 await page.setViewportSize({width:375,height:900});
 assert.equal(await page.locator('.topnav button').count(),8);
 // Do not assume overflow if the browser fits all entries; clicking actual mobile navigation is the acceptance check.
 console.log('Demo mobile navigation:',await page.locator('.topnav').evaluate(el=>({width:el.clientWidth,scrollWidth:el.scrollWidth,viewport:innerWidth})));
 await page.locator('nav [data-view="reports"]').click();
 await page.setViewportSize({width:1440,height:950});
 await page.locator('[data-action="executive-xlsx"]:enabled').waitFor();
 assert.equal(await page.locator('.exec-metric-jobs strong').innerText(),'100');
 assert.equal(await page.locator('.exec-metric-artwork strong').innerText(),'80');
 assert.equal(await page.locator('[data-action="executive-check-identity"]').count(),0);
 assert.match(await page.locator('.exec-demo-banner').last().innerText(),/DEMO MODE/);
 await page.locator('select[name="bu"]').selectOption({label:'DEMO BU • Writing'});
 await page.locator('#executive-filter button[type="submit"]').click();
 assert.equal(await page.locator('.exec-metric-jobs strong').innerText(),'33');
 await page.locator('[data-action="executive-toggle-demo"]').click();
 assert.equal(await page.locator('.exec-metric-jobs strong').innerText(),'100');
 await page.reload();await page.locator('[data-action="executive-xlsx"]:enabled').waitFor();
 assert.equal(await page.locator('.exec-metric-jobs strong').innerText(),'100');
 await page.locator('nav [data-view="dashboard"]').click();
 assert.ok(!(await page.locator('main').innerText()).includes('PRIVATE JOB SENTINEL'));
 assert.equal(await page.locator('[data-action="drive-save"]').count(),0);
 await page.locator('nav [data-view="library"]').click();
 assert.ok(!(await page.locator('main').innerText()).includes('PRIVATE CATALOG SENTINEL'));
 assert.ok(await page.locator('.catalog-row').count()>=5);
 await page.locator('[data-view="admin-demo"]').click();
 assert.equal(await page.getByRole('button',{name:'Protected / Locked'}).count(),2);
 assert.ok(await page.getByRole('button',{name:'Protected / Locked'}).first().isDisabled());
 assert.equal(await page.locator('[data-action="demo-member-save"][data-member="owner"]').count(),0);
 await page.locator('[data-demo-role="sales"]').selectOption('Designer');
 await page.locator('[data-member="sales"]').click();
 assert.equal(await page.locator('[data-demo-role="sales"]').inputValue(),'Designer');
 const keys=await page.evaluate(()=>({jobs:localStorage.getItem('sccustom-artwork-studio-v1'),catalog:localStorage.getItem('sccustom-product-masters-v2'),demo:localStorage.getItem('sccustom-artwork-studio-v1-admin-demo')}));
 assert.equal(keys.jobs,saved);assert.equal(keys.catalog,catalog);assert.ok(keys.demo);assert.deepEqual(requests,[]);
 await page.locator('[data-view="profile"]').first().click();await page.locator('[data-action="entry-home"]').click();
 await page.locator('[data-action="entry-guest"]').click();await page.locator('[data-design-tools]').waitFor();
 for(const view of ['dashboard','reports','library','admin-demo'])assert.equal(await page.locator('[data-view="'+view+'"]').count(),0);
 console.log('Guest Admin-Demo: dashboard filters/reset/reload, isolated jobs/catalog, protected Owner/Admin, no real requests; regular Guest restrictions unchanged');
}finally{await browser.close();}
