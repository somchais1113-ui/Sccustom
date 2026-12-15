import test from 'node:test';
import assert from 'node:assert/strict';
import {qualityScore,penQuality,contrastRatio} from '../quality-check.js';
import {PRODUCT,newJob,position} from '../data.js';
import {validPrintArea,penOverlayFrame} from '../print-layout.js';
import {preflight} from '../exporter.js';
import {sleeveGeometry,sleeveSvg,sleeveQuality,sleeveFaceLayout,sleeveHasLiveText,printSpec} from '../sleeve-studio.js';

test('manual print area is centered, physically scaled and does not unlock production',()=>{
 const j=newJob();j.printAreaOverride={width:40,height:6};
 j.logo={sourceType:'svg',name:'a.svg',vector:true,aspect:5,viewBox:'0 0 100 20',markup:'<rect width="100" height="20" fill="#000000"/>'};
 const f=position(j).safe;
 assert.equal(f.outerWidth,40);assert.equal(f.outerHeight,6);assert.equal(f.verified,false);
 assert.equal(penOverlayFrame(f,140).widthPct,100*40/140);
 assert.equal(validPrintArea({width:999,height:6},PRODUCT),false);
 assert.ok(preflight(j).some(i=>i.code==='profile'));
 j.fit=55;j.offsetX=2;const layout=position(j);
 assert.equal(layout.offsetX,2);assert.ok(layout.parts.every(p=>p.x>=f.x));
 assert.equal(penQuality(layout,{inkColors:['#000000'],background:'#ffffff'}).find(c=>c.name==='Contrast').state,'pass');
});
test('quality score excludes untested observations and contrast reports unknown correctly',()=>{
 assert.equal(contrastRatio('#000000','#ffffff'),21);
 assert.equal(contrastRatio('#010101',null),null);
 assert.equal(qualityScore([{state:'pass'},{state:'warn'},{state:'unknown'}]),75);
 assert.equal(qualityScore([{state:'unknown'}]),null);
});
test('independent sleeve panels render on correct geometry, no editor overlay in exports',()=>{
 const spec={style:'sleeve',length:167,width:58,height:34,bleed:3,glue:12,mode:'CMYK',c:100,m:59,y:0,k:52,faces:{
  front:{text:'Front proof',textHeight:6,textColor:'#ffffff',textX:4,textY:0},
  'side-a':{logo:{name:'logo.svg',markup:'<rect width="10" height="2" fill="#ffffff"/>',viewBox:'0 0 10 2'},logoWidth:50,logoHeight:10,logoX:-5,logoY:0},
  glue:{text:'Do not print'},
 }};
 const g=sleeveGeometry(spec);
 const front=sleeveFaceLayout(spec,g.panels.find(p=>p.id==='front'));
 assert.equal(front.text.offsetX,4);
 const svg=sleeveSvg(spec);
 assert.match(svg,/data-panel-art="side-a"/);
 assert.match(svg,/data-panel-art="front".*Front proof/);
 assert.doesNotMatch(svg,/EditorOverlay|Do not print/);
 assert.match(sleeveSvg(spec,11,false,{selected:'front',guide:true}),/EditorOverlay/);
 assert.match(sleeveSvg(spec,false,true),/Front proof/);
 assert.equal(sleeveHasLiveText(spec),true);
 assert.equal(printSpec(spec).artwork.faces.length,4);
 assert.ok(sleeveQuality(spec).some(c=>c.name==='ไฟล์ผลิต'&&c.state==='warn'));
});
