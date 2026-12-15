import test from 'node:test';
import assert from 'node:assert/strict';
import {convertProductionFile,fileFormat,plotterPdf,plotterSvg,readPlotter} from '../file-converter.js';

const plot='IN;IP0,0,400,200;SP1;PA;PU0,0;PD400,0,400,200,0,200,0,0;PU;SP0;';

test('PLT drawing uses 40 units per mm in SVG and editable vector PDF',async()=>{
  const drawing=readPlotter(plot);
  assert.equal(drawing.widthMm,10.2);
  assert.equal(drawing.heightMm,5.2);
  assert.equal(drawing.paths.length,1);
  const svg=plotterSvg(drawing);
  assert.match(svg,/width="10\.2mm" height="5\.2mm"/);
  assert.match(svg,/points="0\.1,5\.1 10\.1,5\.1 10\.1,0\.1/);
  const pdf=plotterPdf(drawing);
  assert.match(pdf,/^%PDF-1\.4/);
  assert.match(pdf,/MediaBox \[0 0 28\.913386 14\.740157\]/);
  assert.doesNotMatch(pdf,/\/Subtype \/Image/);
  const start=Number(pdf.match(/startxref\n(\d+)/)[1]);
  assert.equal(pdf.slice(start,start+4),'xref');
  const file=new File([plot],'sample.PLT');
  assert.equal((await convertProductionFile(file,'svg')).type,'image/svg+xml');
  assert.equal(await (await convertProductionFile(file,'pdf')).text(),pdf);
  assert.equal(fileFormat('test.JPEG'),'jpg');
});

test('relative moves and arcs preserve the plot and unsafe scale commands report an error',()=>{
  const drawing=readPlotter('IN;SP1;PU40,40;PR;PD40,0;AA1,1,90;PU;PA80,80;CI40;PU;');
  assert.deepEqual(drawing.paths[0].points.slice(0,2),[[40,40],[80,40]]);
  assert.equal(drawing.paths.length,2);
  assert.throws(()=>readPlotter('IN;SC0,10,0,10;SP1;PD20,20;'),/SC/);
  assert.throws(()=>readPlotter('IN;SP1;PU;LBLabel;'),/LB/);
  assert.throws(()=>readPlotter('IN;SP1;PU0,0;PD20;'),/คู่ X\/Y/);
});

test('RAR alone accepts a 40 MB input and rejects 40 MB plus one byte before reading',async()=>{
  const read=async()=>{throw Error('reading the archive');};
  await assert.rejects(convertProductionFile({name:'production.RAR',size:40_000_000,arrayBuffer:read},'zip'),/reading the archive/);
  await assert.rejects(convertProductionFile({name:'production.rar',size:40_000_001,arrayBuffer:read},'zip'),/เกิน 40 MB/);
  await assert.rejects(convertProductionFile({name:'production.png',size:20_000_001},'jpg'),/เกิน 20 MB/);
});
