import test from 'node:test';
import assert from 'node:assert/strict';
import { BRANDS, createBrandLogoRegistry, isBrandLogoPath } from '../brand-logos.js';
import { access } from 'node:fs/promises';
import { CATALOG_BRANDS, newJob, escapeHtml } from '../data.js';
import {artworkSheetPlan,customerProofMarkup} from '../artwork-sheet.js';

test('managed brands have stable IDs and no job-upload entry', () => {
  assert.equal(BRANDS.length, 10);
  assert.equal(new Set(BRANDS.map(x=>x.id)).size, 10);
  assert.ok(!BRANDS.some(x=>x.id==='custom'));
});

test('only configured and loadable logo assets are offered under a GitHub Pages subpath', async () => {
  const attempts = [];
  const registry = createBrandLogoRegistry({
    quantum:'assets/brand-logos/quantum.svg',
    elephant:'assets/brand-logos/elephant.png',
    elfen:'https://example.org/elfen.png',
    sccustom:null,
  }, async url => { attempts.push(url); return url.endsWith('quantum.svg'); });
  await registry.initialize('https://example.github.io/Sccustom/');
  assert.equal(registry.get('quantum').url,'https://example.github.io/Sccustom/assets/brand-logos/quantum.svg');
  assert.equal(registry.status('quantum'),'ready');
  assert.equal(registry.get('elephant'),null);
  assert.equal(registry.status('elephant'),'unavailable');
  assert.equal(registry.status('elfen'),'unavailable');
  assert.equal(registry.status('sccustom'),'unset');
  assert.equal(attempts.length,2);
  assert.ok(!isBrandLogoPath('assets/brand-logos/../elfen.svg'));
});

test('supplied logos belong to the expected catalog brands and exist under the Pages subpath', async () => {
  const base='https://example.github.io/Sccustom/';
  const registry=createBrandLogoRegistry(undefined,async url=>{
    const asset=url.slice(base.length);
    await access(new URL('../'+asset,import.meta.url));
    return true;
  });
  await registry.initialize(base);
  for(const id of ['quantum','elephant','elfen','uni','master-art','ultimatum','artifact','cross']){
    assert.equal(registry.get(id)?.url,`${base}assets/brand-logos/${id}.png`);
    assert.ok(CATALOG_BRANDS.some(brand=>brand.id===id));
  }
  for(const id of ['mitsubishi','sccustom'])assert.equal(registry.status(id),'unset');
});

test('unset brands print the real brand name instead of an imported per-job mark', () => {
  for(const brand of ['Mitsubishi','Unconfigured']){
    const j=newJob();
    j.productSpec.brand=brand;
    j.brandId='quantum';
    j.customBrandLogo='data:image/png;base64,unused';
    const html=customerProofMarkup(artworkSheetPlan(j),escapeHtml,x=>x);
    assert.match(html,new RegExp('<strong>'+brand+'</strong>'));
    assert.doesNotMatch(html,/data:image\/png;base64,unused|class="brand-img"/);
  }
});
