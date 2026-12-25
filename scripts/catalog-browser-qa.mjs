import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { GENERATED_PRODUCTS } from '../generated-product-catalog.js';

const base = process.env.CATALOG_QA_URL || 'http://127.0.0.1:8765/';
const browser = await chromium.launch({headless:true,args:['--no-sandbox']});
try {
  const page = await browser.newPage({viewport:{width:1440,height:950}});
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.locator('[data-choice=essential]').click();
  await page.locator('[data-action=entry-guest]').click();
  await page.getByRole('link',{name:'Customize Studio',exact:true}).click();
  const models = page.locator('[data-product]');
  for (const product of GENERATED_PRODUCTS) {
    await page.locator('[data-product-brand]').selectOption(product.brand);
    assert.ok(await models.locator('option').evaluateAll((options,id)=>options.some(o=>o.value===id),product.id),product.id);
    await models.selectOption(product.id);
    const tiles = page.locator('.product-colour-tile');
    await tiles.first().waitFor();
    assert.equal(await tiles.count(),product.variants.length,product.id);
    await page.waitForFunction(count=>{const imgs=[...document.querySelectorAll('.product-colour-tile img')];return imgs.length===count && imgs.every(i=>i.complete&&i.naturalWidth>0)},product.variants.length);
  }
  await page.locator('[data-product-brand]').selectOption('Quantum');
  const quantum = await models.locator('option').evaluateAll(options=>options.map(o=>o.value).filter(Boolean));
  for (const id of ['QTM-341224','QTM-295844','QTM-303884','QTM-306038','QTM-314231']) assert.ok(quantum.includes(id),id);
  console.log('Catalog browser passed:',GENERATED_PRODUCTS.length,'source models,',GENERATED_PRODUCTS.reduce((n,p)=>n+p.variants.length,0),'colours, all previews decoded; legacy model retained');
} finally { await browser.close(); }
