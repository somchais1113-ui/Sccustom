import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PRODUCT,newJob,ink,inkSelection,customPantoneId,printInkSummary} from '../data.js';
import {preflight} from '../exporter.js';
import {artworkSheetPlan,customerProofMarkup} from '../artwork-sheet.js';
import {escapeHtml} from '../data.js';
import {artworkSvg} from '../vector.js';
import {layoutFor} from '../print-layout.js';
import {printSide,stickerPhoto,stickerPhotoState,stickerPhotoSummary} from '../sticker-photo.js';

const vector=(job,colors=['#000000'])=>{
  job.logo={sourceType:'svg',vector:true,palette:colors,aspect:4,viewBox:'0 0 40 10',markup:colors.map((c,i)=>'<rect x="'+(i*5)+'" y="1" width="5" height="5" fill="'+c+'"/>').join('')};
  return job;
};

test('print sides switch between the supplied photo, an explicitly missing-side guide, and an attached raster',()=>{
  const j=newJob(),v=PRODUCT.variants[0];
  assert.equal(printSide(j),'opposite');
  assert.equal(stickerPhoto(j,PRODUCT,v),v.photo);
  j.stickerHandling='remove';
  assert.equal(stickerPhotoState(j,PRODUCT,v),'pending');
  j.printSide='standard';
  assert.equal(layoutFor(j,PRODUCT).safe.verified,false);
  assert.equal(layoutFor(j,PRODUCT).safe.locationId,'barrel-standard');
  assert.equal(stickerPhoto(j,PRODUCT,v),'assets/pen-side-placeholder.svg');
  assert.equal(stickerPhotoSummary(j,PRODUCT,[v]),'side-missing');
  assert.ok(preflight(j).some(i=>i.code==='profile'&&i.level==='block'));
  j.sidePhotos={productId:PRODUCT.id,photos:{[v.id]:'data:image/webp;base64,dGVzdA=='}};
  assert.equal(stickerPhoto(j,PRODUCT,v),j.sidePhotos.photos[v.id]);
  assert.equal(stickerPhotoSummary(j,PRODUCT,[v]),'side-unpatched');
  assert.equal(stickerPhotoSummary(j,PRODUCT,PRODUCT.variants),'side-missing');
  assert.equal(artworkSheetPlan(j).barrel,false);
  j.sidePhotos.photos[v.id]='javascript:alert(1)';
  assert.equal(stickerPhoto(j,PRODUCT,v),'assets/pen-side-placeholder.svg');
});

test('custom swatch stores an exact spot reference without claiming a physical match',()=>{
  const j=vector(newJob());
  const code=customPantoneId('Pantone 185 c','#ab142d');
  j.sharedInks=[code];
  assert.equal(ink(code).name,'PANTONE 185 C');
  assert.equal(ink(code).hex,'#ab142d');
  assert.equal(customPantoneId('185'),null);
  assert.equal(customPantoneId('185 C','red'),null);
  assert.equal(ink('unseen').key,null);
  const plan=artworkSheetPlan(j);plan.brand={url:'brand.svg',name:'Brand'};
  assert.match(customerProofMarkup(plan,escapeHtml,x=>x),/PANTONE 185 C/);
  assert.match(artworkSvg(j,'sky'),/PANTONE 185 C/);
  assert.match(artworkSvg(j,'sky'),/#ab142d/);
});

test('actual color count requires matching vector layers and distinct valid inks on each enabled barrel',()=>{
  const j=vector(newJob(),['#000000','#00ff00']);
  j.inkCount=2;
  j.sharedInks=['red',customPantoneId('186 C')];
  assert.equal(inkSelection(j,'sky').count,1);
  assert.equal(printInkSummary(j).count,null);
  assert.ok(preflight(j).some(i=>i.code==='inks'&&i.level==='block'));
  j.sharedInks=['white',customPantoneId('186 U')];
  assert.equal(printInkSummary(j).count,2);
  j.sameInk=false;
  j.variants.sky.inks=['custom-pantone','red'];
  assert.equal(printInkSummary(j).count,null);
  j.variants.sky.enabled=false;
  assert.equal(printInkSummary(j).count,2);
  j.inkCount=1;
  assert.equal(printInkSummary(j).count,null);
  j.productionMethod='Engraving';
  assert.equal(printInkSummary(j).count,0);
  assert.equal(preflight(j).some(i=>i.code==='inks'),false);
  assert.equal(printInkSummary(newJob()).count,null);
});

test('refresh uses the 1.4 second landing target and keeps the short exit fade',()=>{
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
  assert.match(html,/startup-orbit 1\.4s/);
  assert.match(html,/startup-glint 1\.4s/);
  assert.match(app,/landingDurationMs=1400/);
  assert.match(app,/Math\.max\(0,landingDurationMs-exitDurationMs-elapsed\)/);
  assert.match(app,/classList.add\('startup-ready'\)/);
  assert.match(html,/startup-exit \.2s/);
});
