import test from 'node:test';
import assert from 'node:assert/strict';
import {buildRealisticFixture} from '../scripts/executive-realistic-fixture.mjs';
test('actual backend computes and reconciles a multi-month 84-job dataset across 10 test users and four BUs',()=>{
 const f=buildRealisticFixture();
 assert.equal(f.summary.totals.jobs,84);
 assert.equal(f.summary.totals.users,10);
 assert.equal(f.summary.bus.length,4);
 assert.equal(f.summary.months.length,3);
 assert.equal(f.summary.totals.quantity,f.oracle.reduce((sum,j)=>sum+j.qty,0));
 assert.equal(f.summary.details.length,84);
 const filtered=f.report({bu:'BU DEMO A',brand:'Quantum'}).data;
 assert.equal(filtered.totals.jobs,f.oracle.filter(j=>j.bu==='BU DEMO A'&&j.brand==='Quantum').length);
});
