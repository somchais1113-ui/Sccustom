import test from 'node:test';
import assert from 'node:assert/strict';
import {newFolder,selectFolderMaster,folderGeometry} from '../folder-geometry.js';
import {folderSvg} from '../folder-export.js';

test('Binder 35 has separate 6.5 mm hinge measurements on both technical faces',()=>{
  const draft=newFolder();
  selectFolderMaster(draft,'binder-35');
  draft.guides=true;
  for(const face of ['outside','inside']){
    const geometry=folderGeometry(draft,face);
    assert.equal(geometry.width,540);
    assert.deepEqual(geometry.panels.map(p=>p.w),[246,35,246]);
    assert.deepEqual(geometry.hinges.map(p=>p.w),[6.5,6.5]);
    const svg=folderSvg(draft,face,{},'editor',true);
    assert.equal((svg.match(/แนวความกว้างร่องสัน 6\.5 mm\./g)||[]).length,2);
    assert.match(svg,/>540 mm</);
    assert.doesNotMatch(folderSvg(draft,face,{},'proof'),/แนวความกว้างร่องสัน/);
    assert.doesNotMatch(folderSvg(draft,face,{},'cut'),/แนวความกว้างร่องสัน/);
  }
});
test('Custom reference dimensions do not override other folders',()=>{
  const draft=newFolder();
  selectFolderMaster(draft,'binder-35');
  Object.assign(draft,{front:282,back:282,spine:69,hinge:3.5,guides:true});
  assert.equal(folderGeometry(draft,'outside').width,640);
  assert.equal((folderSvg(draft,'outside',{},'editor',true).match(/แนวความกว้างร่องสัน 3\.5 mm\./g)||[]).length,2);
  draft.guides=false;
  assert.doesNotMatch(folderSvg(draft,'outside',{},'editor',true),/แนวความกว้างร่องสัน/);
});
