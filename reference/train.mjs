// Nearest-centroid baseline on annotated aspect ratios, not a pixel detector.
import {readFileSync} from 'node:fs';
const {parts}=JSON.parse(readFileSync(new URL('./horse.json',import.meta.url)));
const rows=parts.filter(p=>/^(finger|slot_top|slot_bottom)$/.test(p.part));
const label=p=>p.part==='finger'?'finger':'slot';
const feature=p=>(p.x2-p.x1)/(p.y2-p.y1);
function fit(data){
 return Object.fromEntries(['finger','slot'].map(c=>{
  const xs=data.filter(p=>label(p)===c).map(feature);
  return [c,xs.reduce((a,b)=>a+b,0)/xs.length];
 }));
}
const scores=rows.map(p=>{
 const m=fit(rows.filter(q=>q.view_id!==p.view_id)),x=feature(p);
 return (Math.abs(x-m.slot)<Math.abs(x-m.finger)?'slot':'finger')===label(p);
});
console.log({centroids:fit(rows),sameProductCrossView:scores.filter(Boolean).length,total:rows.length});
