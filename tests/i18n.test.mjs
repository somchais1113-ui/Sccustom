import test from 'node:test';
import assert from 'node:assert/strict';
import {LANGUAGES,currentLanguage,changeLanguage,translateLabel,languageDialog,applyUiLanguage} from '../i18n.js';

test('language menu contains the 14 requested languages with unique locale IDs',()=>{
  assert.equal(LANGUAGES.length,14);
  assert.equal(new Set(LANGUAGES.map(l=>l.code)).size,14);
  for(const code of ['th','en','ar','zh','nl','fr','de','it','ja','ko','my','ru','es','vi']){
    assert.ok(LANGUAGES.find(l=>l.code===code));
  }
  assert.equal(LANGUAGES.find(l=>l.code==='ar').dir,'rtl');
});
test('switching locale is isolated from artwork data and has safe fallback',()=>{
  const before=currentLanguage();
  try{
    assert.equal(changeLanguage('en'),true);
    assert.equal(translateLabel('สร้าง Artwork'),'Create artwork');
    assert.equal(translateLabel('ตั้งค่าสีและรูปแบบ'),'Colours and configuration');
    assert.equal(translateLabel('ข้อมูลลูกค้า'),'Customer information');
    assert.equal(translateLabel('QTM-341224'),'QTM-341224');
    assert.equal(changeLanguage('xx'),false);
    assert.equal(currentLanguage(),'en');
    assert.equal(changeLanguage('ja'),true);
    assert.equal(translateLabel('ตรวจสอบและส่งออก'),'確認と書き出し');
    assert.equal(translateLabel('พื้นที่พิมพ์ (1:1)'),'Print area (1:1)');
  }finally{changeLanguage(before);}
});
test('dialog has a selected state, meaningful labels and no external services',()=>{
  const before=currentLanguage();
  try{
    changeLanguage('th');
    const html=languageDialog();
    const aec=html.match(/aria-labelledby="language-aec-title">([\s\S]+?)<\/section>/)[1];
    const all=html.match(/aria-label="Website languages">([\s\S]+?)<footer/)[1];
    assert.deepEqual([...aec.matchAll(/data-code="([a-z]+)"/g)].map(match=>match[1]),['th','my','vi']);
    assert.equal((all.match(/data-action="language-select"/g)||[]).length,14);
    assert.match(html,/role="dialog" aria-modal="true"/);
    assert.match(html,/data-code="th" aria-pressed="true"/);
    assert.equal((aec.match(/aria-pressed="true"/g)||[]).length,1);
    assert.equal((all.match(/aria-pressed="true"/g)||[]).length,1);
    assert.match(html,/role="group" aria-label="Website languages"/);
    assert.match(html,/Select your language/);
    assert.doesNotMatch(html,/translate\.google|fetch\(/);
    assert.doesNotThrow(()=>applyUiLanguage(null));
  }finally{changeLanguage(before);}
});
