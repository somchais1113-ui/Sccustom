/* Synthetic browser QA only. No requests to live Apps Script or real accounts. */
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const root=process.env.FOLDER_QA_URL||'http://127.0.0.1:8765/';
const sample={enabled:true,events:6,totals:{users:1,jobs:1,artworks:1,revisions:1,approved:1,firstPass:0,exports:2,quantity:1500,activeSeconds:120,averageApprovalSeconds:3600},users:[{key:'test@dhas.com',name:'Synthetic User',bu:'BU Test',jobs:1,artworks:1,revisions:1,exports:2,quantity:1500,activeSeconds:120}],bus:[{key:'BU Test',jobs:1}],months:[{key:'2026-12',jobs:1}],availableBUs:['BU Test'],availableBrands:['Quantum'],availableUsers:[{key:'test@dhas.com',name:'Synthetic User'}],registered:[{email:'test@dhas.com',name:'Synthetic User',bu:'BU Test'}],methods:{Silkscreen:1},products:{'Quantum / Q1':1},formats:{'draft-pdf':1},revisionCauses:{'Reopened after approval':1},details:[{jobId:'ART-2026-000001',user:'Synthetic User',bu:'BU Test',brand:'Quantum',product:'Q1',revision:2,quantity:1500,approved:true,updatedAt:'2026-12-25T02:00:00.000Z'}]};
async function setup(role){
 const page=await browser.newPage({viewport:{width:1440,height:950},acceptDownloads:true});
 await page.addInitScript(({role})=>{
   localStorage.setItem('sccustom-display-profile-v2',JSON.stringify({email:'test@dhas.com',name:'Synthetic User'}));
   localStorage.setItem('dhas-privacy-consent-v1',JSON.stringify({version:1,preferences:true,analytics:false}));
   sessionStorage.setItem('sccustom-entry-mode-v1','google');
   const jwt='x.'+btoa(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600})).replace(/=+$/,'')+'.x';
   sessionStorage.setItem('sccustom-hub-credential-v1',jwt);
 },{role});
 let summaryCalls=0;
 await page.route(/\/hub-client\.js(?:\?.*)?$/,route=>route.fulfill({contentType:'text/javascript',body:`export function createHubClient(){return {close(){},async request(action,token,payload){if(action==='auth.me')return {email:'test@dhas.com',role:${JSON.stringify(role)}};if(action==='analytics.summary')return ${JSON.stringify(sample)};if(action==='analytics.record')return {accepted:payload.events.map(e=>e.id),duplicates:[]};if(action==='analytics.bu.save')return {auditLogged:true};throw Error('Unexpected synthetic RPC '+action);}};} export const validBridgeUrl=()=>true;`}));
 page.on('console',()=>{});
 await page.goto(root,{waitUntil:'domcontentloaded'});
 return page;
}
try{
 const page=await setup('Admin');
 await page.locator('#startup-splash').waitFor({state:'hidden',timeout:10000});
 await page.locator('.topnav [data-view="reports"]').waitFor();
 await page.locator('.topnav [data-view="reports"]').click();
 await page.getByRole('heading',{name:'Executive Dashboard'}).waitFor();
 await page.locator('.exec-stat').filter({hasText:'Recorded QTY'}).filter({hasText:'1,500'}).waitFor();
 assert.equal(await page.getByText('Synthetic User',{exact:true}).count()>0,true);
 assert.equal(await page.getByText('BU Test',{exact:true}).count()>0,true);
 const downloadPromise=page.waitForEvent('download');
 await page.getByRole('button',{name:'Export CSV'}).click();
 const download=await downloadPromise;
 assert.match(download.suggestedFilename(),/SCCUSTOM-Executive.*\.csv/);
 assert.match(await readFile(await download.path(),'utf8'),/ART-2026-000001/);
 const xlsxWait=page.waitForEvent('download');
 await page.getByRole('button',{name:'Excel (.xlsx)'}).click();
 const xlsx=await xlsxWait;assert.match(xlsx.suggestedFilename(),/\.xlsx$/);
 assert.equal((await readFile(await xlsx.path())).subarray(0,2).toString(),'PK');
 await mkdir('executive-qa',{recursive:true});
 await page.screenshot({path:'executive-qa/desktop.png',fullPage:true,animations:'disabled'});
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'executive-qa/mobile.png',fullPage:true,animations:'disabled'});
 assert.equal(await page.locator('.exec-stat-grid').evaluate(el=>el.scrollWidth<=el.clientWidth+2),true);
 const ordinary=await setup('Designer');
 await ordinary.locator('[data-design-tools]').waitFor();
 assert.equal(await ordinary.locator('.topnav [data-view="reports"]').count(),0);
 assert.equal(await ordinary.locator('.topnav [data-view="library"]').count(),0);
 await ordinary.goto(root+'?view=reports',{waitUntil:'domcontentloaded'});
 await ordinary.locator('[data-design-tools]').waitFor();
 assert.equal(await ordinary.locator('[data-executive-dashboard]').count(),0);
 console.log('Executive synthetic browser QA passed: Admin report, CSV, responsive cards, ordinary direct route blocked.');
}finally{await browser.close();}
