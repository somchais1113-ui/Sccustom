import test from 'node:test';
import assert from 'node:assert/strict';
import {trackerRecord,trackerEndpoint,trackerWriteKey,trackerReplyMatches} from '../team-tracker.js';

test('team tracker receives only job metadata typed for that purpose',()=>{
 const job={id:'ART-2026-000123',representative:'ทีมทดสอบ',customer:'private',po:'secret',logo:{data:'private file'}};
 const p={brand:'Quantum',model:'341224'};
 assert.deepEqual(trackerRecord(job,p),{jobId:job.id,representative:'ทีมทดสอบ',brand:'Quantum',model:'341224'});
 assert.equal(trackerRecord({...job,representative:'=1+1'},p),null);
 assert.equal(trackerRecord({...job,representative:''},p),null);
 assert.equal(trackerRecord({...job,id:'not a job'},p),null);
});
test('same browser and job reuse the same update key, never a shared secret',()=>{
 const m=new Map(),s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 let n=1;const c={getRandomValues:a=>a.fill(n++)};
 const first=trackerWriteKey('ART-2026-000123',s,c);
 assert.match(first,/^[0-9a-f]{64}$/);
 assert.equal(trackerWriteKey('ART-2026-000123',s,c),first);
 assert.notEqual(trackerWriteKey('ART-2026-000124',s,c),first);
});
test('only intended Apps Script links and matching reply nonces are accepted',()=>{
 assert.equal(trackerEndpoint('https://attacker.invalid/macros/s/example/exec'),'');
 assert.equal(trackerEndpoint('https://script.google.com/macros/s/test/exec'),'https://script.google.com/macros/s/test/exec');
 const e={origin:'https://abc-script.googleusercontent.com',data:{type:'sccustom.team-tracker',nonce:'test',ok:true}};
 assert.equal(trackerReplyMatches(e,'test'),true);
 assert.equal(trackerReplyMatches({...e,origin:'https://abc-script.googleusercontent.com.invalid'},'test'),false);
 assert.equal(trackerReplyMatches(e,'other'),false);
});
