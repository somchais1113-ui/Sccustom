import test from 'node:test';
import assert from 'node:assert/strict';
import {sleeveGeometry,sleeveSvg} from '../sleeve-studio.js';
import {rosterNames,groupRoster,rosterProof} from '../engraving-roster.js';

const sleeve={length:167,width:58,height:34,bleed:3,glue:12,style:'wrap',
  artWidth:167,artHeight:126,offsetX:0,offsetY:0,mode:'PMS',pms:'286 C, 123 C',
  spotPreview:'#003a66',stock:'อาร์ตการ์ด',texture:'เรียบด้าน',stockCode:'ART-250',gsm:250};
test('sleeve SVG dimensions match the trimmed panels, bleed and glue tab',()=>{
  const wrap=sleeveGeometry(sleeve);
  assert.deepEqual(wrap.panels.map(p=>[p.y,p.h]),[[0,34],[34,58],[92,34]]);
  assert.equal(wrap.netHeight,126);
  const sleeveSpec={...sleeve,style:'sleeve'};
  const closed=sleeveGeometry(sleeveSpec);
  assert.deepEqual(closed.panels.map(p=>[p.y,p.h]),[[0,34],[34,58],[92,34],[126,58],[184,12]]);
  assert.equal(closed.netHeight,196);
  assert.match(sleeveSvg(sleeve),/width="173mm" height="132mm"/);
  assert.match(sleeveSvg(sleeveSpec),/width="173mm" height="202mm"/);
  assert.match(sleeveSvg(sleeveSpec),/id="Crease".*id="Cut"/);
  assert.match(sleeveSvg(sleeveSpec),/286 C.*123 C.*ART-250/);
  assert.doesNotMatch(sleeveSvg(sleeveSpec,false,true),/id="Cut"|id="Crease"/);
});

test('engraving keeps input order and places one product on a 70-name proof',()=>{
  const names=rosterNames('  '+Array.from({length:70},(_,i)=>'Client '+(i+1)).join('\r\n\r\n')+'\r\n');
  const rows=names.map(text=>({text,viewBox:'0 0 10 5',markup:'<path fill="#000000" d="M0 0H10V5Z"/>',width:10,height:5}));
  const groups=groupRoster(rows);
  assert.deepEqual(groups.map(group=>[group.from,group.to]),[[1,10],[11,20],[21,30],[31,40],[41,50],[51,60],[61,70]]);
  assert.deepEqual(groups.flatMap(group=>group.entries.map(e=>e.text)),names);
  const html=rosterProof({rows,groups,sample:rows[0],model:'Quantum',variant:'Blue',customer:'<Test>',jobId:'J1',fontName:'Prompt',length:140,width:26,photo:'https://example.test/pen.webp'});
  assert.equal((html.match(/class="roster-proof-page"/g)||[]).length,2);
  assert.equal((html.match(/<img /g)||[]).length,1);
  assert.match(html,/ENGRAVING · &lt;Test&gt;/);
});
