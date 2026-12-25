import {installPrivacyDom} from './fixture-privacy-dom.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
test('public capabilities page renders all twelve demo service categories without workspace navigation or session',async()=>{
 const app={innerHTML:'',addEventListener(){}};
 globalThis.document={baseURI:'https://example.github.io/Sccustom/?view=capabilities',querySelector:(sel)=>sel==='#app'?app:null,querySelectorAll:()=>[]};
 globalThis.localStorage={getItem:()=>null,setItem(){}};
 globalThis.window={location:{search:'?view=capabilities'}};
 installPrivacyDom(globalThis.document);
  await import('../app.js');
 assert.match(app.innerHTML,/บริการของเรา · เราทำอะไรได้บ้าง/);
 assert.match(app.innerHTML,/capability-hero-image/);
 assert.match(app.innerHTML,/capability-jump/);
 assert.doesNotMatch(app.innerHTML,/target="_blank"/);
 for(const id of ['silkscreen','engraving','carton','sleeve','folder','barcode','qr','template','sticker','converter','image','enhance']){
   assert.ok(app.innerHTML.includes('data-capability="'+id+'"'),id);
 }
 assert.doesNotMatch(app.innerHTML,/class="topbar"|data-action="profile-sign-in"|data-action="save"/);
 assert.match(app.innerHTML,/href="\.\/"[^>]*>เริ่มใช้งาน/);
 assert.match(app.innerHTML,/ผลผลิตจริงขึ้นอยู่กับวัสดุ/);
});
