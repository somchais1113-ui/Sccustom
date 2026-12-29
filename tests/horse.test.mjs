import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {horse} from '../reference/model.js';
import {FOLDER_MASTERS,folderComponents,newFolder} from '../folder-geometry.js';
test('Horse stays isolated and slots align across faces',()=>{
 const {model,d,svg}=horse(JSON.parse(readFileSync(new URL('../reference/horse.json',import.meta.url))));
 assert.equal(d.verified,false);assert.equal(model.holes[0].valid,true);
 assert.equal(model.slots.length,2);assert.deepEqual(model.slots.map(s=>s.y),model.mechanism.rings);
 assert.equal(model.mechanism.panel,'back');assert.equal(model.issues.length,0);
 assert.match(svg('inside'),/INDEX/);assert.doesNotMatch(svg('outside'),/INDEX/);
 assert.ok(!FOLDER_MASTERS.some(m=>m.id===d.id));assert.equal(folderComponents(newFolder()).slots,undefined);
});
