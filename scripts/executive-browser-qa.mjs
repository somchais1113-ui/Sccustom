/* Representative QA: actual Apps Script source runs against an isolated Sheets
   fixture. The browser never connects to live Apps Script or real accounts. */
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {buildRealisticFixture} from './executive-realistic-fixture.mjs';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const root=process.env.FOLDER_QA_URL||'http://127.0.0.1:8765/';
const fixture=buildRealisticFixture(),sample=fixture.summary;
const total=sample.totals.quantity.toLocaleString('en-US');
async function setup(owner){
 const email=owner?fixture.ownerEmail:fixture.ordinaryEmail,who=fixture.auth(email);
 assert.equal(who.ok,true);
 const page=await browser.newPage({viewport:{width:1440,height:950},acceptDownloads:true});
 await page.addInitScript(({email,name})=>{
   localStorage.setItem('sccustom-display-profile-v2',JSON.stringify({email,name}));
   localStorage.setItem('dhas-privacy-consent-v1',JSON.stringify({version:1,preferences:true,analytics:false}));
   sessionStorage.setItem('sccustom-entry-mode-v1','google');
   const jwt='x.'+btoa(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600})).replace(/=+$/,'')+'.x';
   sessionStorage.setItem('sccustom-hub-credential-v1',jwt);
 },{email,name:owner?'QA Owner':'QA User 01'});
 await page.route(/\/hub-client\.js(?:\?.*)?$/,route=>route.fulfill({contentType:'text/javascript',body:`export function createHubClient(){return {close(){},async request(action,token,payload){const r=await fetch('/__executive-qa-rpc__',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,payload})});const result=await r.json();if(!result.ok)throw Error(result.error?.message||'QA denied');return result.data;}};} export const validBridgeUrl=()=>true;`}));
 await page.route('**/__executive-qa-rpc__',route=>{
   const {action,payload}=route.request().postDataJSON();
   let result;
   if(action==='auth.me')result=who;
   else if(action==='analytics.summary')result=fixture.report(payload,email);
   else if(action==='analytics.demo')result=fixture.demo(payload,email);
   else if(action==='analytics.record')result={ok:true,data:{accepted:payload.events.map(e=>e.id),duplicates:[]}}; // read-only browser exercise; writes tested on the same real server functions during fixture construction
   else result={ok:false,error:{message:'QA action unavailable'}};
   return route.fulfill({contentType:'application/json',body:JSON.stringify(result)});
 });
 await page.goto(root,{waitUntil:'domcontentloaded'});
 return page;
}
try{
 const page=await setup(true);
 await page.locator('#startup-splash').waitFor({state:'hidden',timeout:10000});
 await page.locator('.topnav [data-view="reports"]').waitFor();
 await page.locator('.topnav [data-view="reports"]').click();
 await page.getByRole('heading',{name:'Executive Dashboard'}).waitFor();
 await page.locator('[data-action=executive-xlsx]:enabled').waitFor();
 // Restore the direct report link only after a fresh server role check (reload regression).
 await page.reload({waitUntil:'domcontentloaded'});
 await page.getByRole('heading',{name:'Executive Dashboard'}).waitFor();
 await page.locator('[data-action=executive-xlsx]:enabled').waitFor();
 assert.equal(new URL(page.url()).searchParams.get('view'),'reports');
 async function filters(fields){
  for(const [name,value] of Object.entries(fields)){
    const input=page.locator('#executive-filter [name="'+name+'"]');
    if(['from','to'].includes(name))await input.fill(value);else await input.selectOption(value);
  }
  await page.locator('#executive-filter button[type=submit]').click();
 }
 // Actual UI selects whole-year and monthly calendar ranges, then manual dates.
 await page.locator('#executive-filter [name="year"]').selectOption('2026');
 await page.locator('#executive-filter [name="month"]').selectOption('all');
 assert.equal(await page.locator('#executive-filter [name="from"]').inputValue(),'2026-01-01');
 assert.equal(await page.locator('#executive-filter [name="to"]').inputValue(),'2026-12-31');
 await page.locator('#executive-filter button[type=submit]').click();
 await page.locator('[data-action=executive-xlsx]:enabled').waitFor();
 await page.locator('.exec-stat').filter({hasText:'Total jobs'}).filter({hasText:'84'}).waitFor();
 await page.locator('#executive-filter [name="month"]').selectOption('11');
 assert.equal(await page.locator('#executive-filter [name="from"]').inputValue(),'2026-11-01');
 assert.equal(await page.locator('#executive-filter [name="to"]').inputValue(),'2026-11-30');
 await page.locator('#executive-filter button[type=submit]').click();
 await page.locator('[data-action=executive-xlsx]:enabled').waitFor();
 const november=fixture.report({from:'2026-11-01',to:'2026-11-30'}).data;
 await page.locator('.exec-stat').filter({hasText:'Recorded QTY'}).filter({hasText:november.totals.quantity.toLocaleString('en-US')}).waitFor();
 await filters({from:'2026-10-01',to:'2026-12-25'});
 assert.equal(await page.locator('#executive-filter [name="month"]').inputValue(),'custom');
 const qty=page.locator('.exec-stat').filter({hasText:'Recorded QTY'});
 await qty.filter({hasText:total}).waitFor();
 await page.locator('.exec-stat').filter({hasText:'Total jobs'}).filter({hasText:'84'}).waitFor();
 assert.equal(await page.locator('#workspace-dock').isVisible(),false);
 assert.equal(await page.getByText('QA User 01',{exact:true}).count()>0,true);
 assert.equal(await page.getByText('BU DEMO A',{exact:true}).count()>0,true);
 // Validate the real Apps Script aggregation of each browser-selected filter, not a static picture.
 const subset=fixture.report({bu:'BU DEMO A',brand:'Quantum'}).data;
 await filters({bu:'BU DEMO A',brand:'Quantum'});
 await qty.filter({hasText:subset.totals.quantity.toLocaleString('en-US')}).waitFor();
 await page.locator('.exec-stat').filter({hasText:'Total jobs'}).filter({hasText:String(subset.totals.jobs)}).waitFor();
 await filters({bu:'',brand:''});
 await qty.filter({hasText:total}).waitFor();
 const downloadPromise=page.waitForEvent('download');
 await page.getByRole('button',{name:'Export CSV'}).click();
 const download=await downloadPromise;
 assert.match(download.suggestedFilename(),/SCCUSTOM-Executive.*\.csv/);
 const csv=await readFile(await download.path(),'utf8');assert.match(csv,/ART-2026-000001/);assert.match(csv,/ART-2026-000084/);
 const xlsxWait=page.waitForEvent('download');
 await page.getByRole('button',{name:'Excel (.xlsx)'}).click();
 const xlsx=await xlsxWait;assert.match(xlsx.suggestedFilename(),/\.xlsx$/);
 const xlsxBytes=await readFile(await xlsx.path());assert.equal(xlsxBytes.subarray(0,2).toString(),'PK');assert.match(xlsxBytes.toString('utf8'),/ART-2026-000084/);
 await mkdir('executive-qa',{recursive:true});
 await writeFile('executive-qa/SCCUSTOM-Executive-QA.xlsx',xlsxBytes);
 await writeFile('executive-qa/SCCUSTOM-Executive-QA.csv',csv);
 await writeFile('executive-qa/verification.json',JSON.stringify({scope:fixture.dataScope,totals:sample.totals,eventRows:fixture.rowCount,months:sample.months,bus:sample.bus,filters:{bu:'BU DEMO A',brand:'Quantum',jobs:subset.totals.jobs,qty:subset.totals.quantity}},null,2));
 await page.screenshot({path:'executive-qa/desktop.png',fullPage:true,animations:'disabled'});
 // Demo is distinct and must reset without any write or mutation to real report.
 await page.getByRole('button',{name:'Demo 100 งาน'}).click();
 await page.locator('.exec-demo-banner').waitFor();
 await page.locator('[data-action=executive-xlsx]:enabled').waitFor();
 await page.locator('.exec-stat').filter({hasText:'Total jobs'}).filter({hasText:'100'}).waitFor();
 assert.equal(await page.locator('#executive-bu').count(),0);
 const demoDownloadWait=page.waitForEvent('download');
 await page.getByRole('button',{name:'Export CSV'}).click();
 const demoDownload=await demoDownloadWait;
 assert.match(demoDownload.suggestedFilename(),/SCCUSTOM-DEMO/);
 assert.match(await readFile(await demoDownload.path(),'utf8'),/DEMO ONLY/);
 // Check chart types and the metric selector on the actual 100-job demo.
 assert.equal(await page.locator('.exec-month-svg').count(),1);
 assert.ok(await page.locator('.exec-svg-point').count()>=9);
 assert.ok(await page.locator('.exec-ring-point').count()>=3);
 assert.equal(await page.locator('.exec-mixbar').count(),1);
 assert.equal(await page.locator('.exec-person-panel .exec-rank-row').count(),5);
 await page.locator('[name="executive-user-metric"]').selectOption('exports');
 assert.equal(await page.locator('[name="executive-user-metric"]').inputValue(),'exports');
 const ranks=await page.locator('.exec-person-panel .exec-rank-values strong').allTextContents();
 assert.ok(ranks.every((v,i)=>i===0||Number(v)<=Number(ranks[i-1])));
 await page.screenshot({path:'executive-qa/demo-100.png',fullPage:true,animations:'disabled'});
 // Mobile must keep the graph in its own scroll area, never widen the page.
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.locator('.exec-analytics-grid').evaluate(el=>el.scrollWidth<=el.clientWidth+2),true);
 await page.screenshot({path:'executive-qa/demo-mobile.png',fullPage:true,animations:'disabled'});
 await page.setViewportSize({width:1440,height:950});
 await page.getByRole('button',{name:'Reset Demo / กลับข้อมูลจริง'}).click();
 await page.locator('[data-action=executive-xlsx]:enabled').waitFor();
 await page.locator('.exec-stat').filter({hasText:'Total jobs'}).filter({hasText:'84'}).waitFor();
 assert.equal(await page.locator('.exec-demo-banner').count(),0);
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'executive-qa/mobile.png',fullPage:true,animations:'disabled'});
 assert.equal(await page.locator('.exec-stat-grid').evaluate(el=>el.scrollWidth<=el.clientWidth+2),true);
 assert.equal(await page.locator('#executive-filter').evaluate(el=>el.scrollWidth<=el.clientWidth+2),true);
 const ordinary=await setup(false);
 await ordinary.locator('[data-design-tools]').waitFor();
 assert.equal(await ordinary.locator('.topnav [data-view="reports"]').count(),0);
 assert.equal(await ordinary.locator('.topnav [data-view="library"]').count(),0);
 await ordinary.goto(root+'?view=reports',{waitUntil:'domcontentloaded'});
 await ordinary.locator('[data-design-tools]').waitFor();
 assert.equal(await ordinary.locator('[data-executive-dashboard]').count(),0);
 console.log('Executive representative browser QA passed:',JSON.stringify({jobs:sample.totals.jobs,users:sample.totals.users,events:fixture.rowCount,quantity:sample.totals.quantity}));
}finally{await browser.close();}
