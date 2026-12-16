import {RAR_MAX_MB,conversionFormats,convertProductionFile,fileFormat} from './file-converter.js?v=20261215-rar40';
import {escapeHtml as escape} from './data.js';
import {downloadBlob} from './exporter.js';
import {translateLabel,currentLanguage} from './i18n.js?v=20261216-mode-select';
import {conversionGuidance,mascotMarkup} from './chang-bird.js?v=20261216-bird-30-inline';

import {bindFileDrop,fileDropOverlay,uploadIcon} from './file-drop.js?v=20261215-packaging01';

const formatGroups=[
  {label:'เวกเตอร์',formats:['svg','pdf']},
  {label:'ภาพ',formats:['png','jpg','webp']},
  {label:'ไฟล์บีบอัด',formats:['zip']},
];
const formatNames={svg:'SVG',pdf:'PDF',png:'PNG',jpg:'JPEG',webp:'WebP',plt:'PLT',hpgl:'HPGL'};
const formatName=format=>formatNames[format]||format.toUpperCase();

function converterGuideBanner(){
  const lang=currentLanguage(),th=lang==='th',guide=conversionGuidance({},lang);
  const steps=th?['เลือกไฟล์','เลือกปลายทาง','แปลงไฟล์','ดาวน์โหลด']:['Choose file','Output format','Convert','Download'];
  return `<section class="chang-bird-converter converter-banner" data-converter-guide data-guide-key="${guide.key}" data-tone="${guide.tone}" aria-label="${th?'คำแนะนำการแปลงไฟล์':'File conversion guide'}">
    <div class="converter-banner-visual" aria-hidden="true"><img src="./assets/converter-banner-bg.webp?v=20261216-live" alt="" width="2172" height="724" decoding="async"></div>
    <div class="chang-bird-converter-copy converter-banner-status">
      <p data-converter-guide-text role="status" aria-live="polite" aria-atomic="true">${escape(guide.text)}</p>
      <p class="converter-banner-subtitle">${th?'พี่ SC พร้อมแปลงไฟล์ทันที':'SC is ready to convert your files'}<br>${th?'สะดวก รวดเร็ว ปลอดภัย':'Quick and convenient'}</p>
    </div>
    <div class="chang-bird-converter-mascot converter-banner-mascot" aria-hidden="true">${mascotMarkup('chang-bird-converter-alpha')}</div>
    <ol class="chang-bird-converter-steps" aria-label="${th?'ขั้นตอนแปลงไฟล์':'Conversion steps'}">
      ${steps.map((label,i)=>`<li data-converter-guide-step="${i+1}" data-state="${i===0?'current':'next'}"${i===0?' aria-current="step"':''}><span aria-hidden="true">${i+1}</span><b>${escape(label)}</b></li>`).join('')}
    </ol>
  </section>`;
}

export function converterPage(){
  return `<main class="content-page converter-page" data-file-converter>
    <div class="page-hero"><div><h1>แปลงไฟล์</h1></div></div>
    ${converterGuideBanner()}
    <section class="panel converter-workspace" aria-label="เลือกและแปลงไฟล์">
      <div class="converter-drop" data-converter-drop>
        <span class="converter-upload-icon">${uploadIcon}</span>
        <strong>ลากไฟล์มาวางที่นี่</strong>
        <button type="button" class="outline-btn converter-pick" data-converter-pick>เลือกไฟล์จากเครื่อง</button>
        <input type="file" id="converter-files" hidden accept=".plt,.hpgl,.svg,.png,.jpg,.jpeg,.webp,.rar" multiple>
        <small>PLT · HPGL · SVG · PNG · JPEG · WebP · RAR</small>
      </div>
      <div class="converter-flow">
        <div class="converter-source"><span>ต้นทาง</span><strong data-converter-source>ตรวจจากไฟล์อัตโนมัติ</strong></div>
        <span class="converter-arrow" aria-hidden="true">→</span>
        <div class="converter-destination">
          <span>ปลายทาง</span>
          <details class="converter-picker" data-converter-picker>
            <summary>
              <span data-converter-selection>เลือกสกุลไฟล์</span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
            </summary>
            <div class="converter-menu">
              <input type="search" aria-label="ค้นหาสกุลไฟล์" placeholder="ค้นหาสกุลไฟล์" data-converter-search>
              <div data-converter-options></div>
            </div>
          </details>
        </div>
        <button type="button" class="primary-btn converter-run" data-convert-all disabled>แปลงไฟล์</button>
      </div>
    </section>
    <section class="panel converter-queue" aria-labelledby="conversion-heading" hidden>
      <h2 id="conversion-heading">ไฟล์ที่เลือก</h2>
      <ul data-converter-list></ul>
    </section>
    <p class="converter-status" data-converter-status role="status"></p>
    <p class="converter-support" data-converter-support>เปิด SVG หรือ PDF เวกเตอร์จากไฟล์ PLT ใน Illustrator แล้วบันทึกเป็น AI ได้</p>
    ${fileDropOverlay('ปล่อยไฟล์เพื่อเพิ่มในรายการ')}
  </main>`;
}

export function bindConverter(root){
  if(!root)return;
  const list=root.querySelector('[data-converter-list]');
  const queue=root.querySelector('.converter-queue');
  const submit=root.querySelector('[data-convert-all]');
  const status=root.querySelector('[data-converter-status]');
  const input=root.querySelector('#converter-files');
  const pick=root.querySelector('[data-converter-pick]');
  const drop=root.querySelector('[data-converter-drop]');
  const source=root.querySelector('[data-converter-source]');
  const support=root.querySelector('[data-converter-support]');
  const picker=root.querySelector('[data-converter-picker]');
  const summary=picker.querySelector('summary');
  const selection=root.querySelector('[data-converter-selection]');
  const search=root.querySelector('[data-converter-search]');
  const options=root.querySelector('[data-converter-options]');
  const entries=[];
  let busy=false,preferred='',checked=false,rejectedInput=false;
  const guide=root.querySelector('[data-converter-guide]');

  function drawOptions(){
    const available=formatGroups.flatMap(group=>group.formats).filter(format=>
      entries.every(entry=>conversionFormats[entry.input].includes(format)));
    const query=search.value.trim().toLowerCase();
    const matches=available.filter(format=>formatName(format).toLowerCase().includes(query)||format.includes(query));
    options.innerHTML=formatGroups.map(group=>{
      const formats=group.formats.filter(format=>matches.includes(format));
      if(!formats.length)return '';
      return `<section class="converter-format-group"><h3>${translateLabel(group.label)}</h3><ul>${formats.map(format=>
        `<li><button type="button" data-batch-format="${format}" aria-pressed="${selection.dataset.format===format}">${formatName(format)}</button></li>`
      ).join('')}</ul></section>`;
    }).join('')||`<p class="converter-menu-empty">${translateLabel(available.length?'ไม่พบสกุลไฟล์ที่ค้นหา':'ไฟล์ชุดนี้มีปลายทางต่างกัน เลือกสกุลในแต่ละแถวได้เลย')}</p>`;
  }
  function drawGuide(){
    if(!guide)return;
    const info=conversionGuidance({total:entries.length,ready:entries.filter(e=>e.blob).length,errors:entries.filter(e=>e.error).length,busy,checked,rejected:rejectedInput},currentLanguage());
    guide.dataset.tone=info.tone;
    guide.dataset.guideKey=info.key;
    const speech=guide.querySelector('[data-converter-guide-text]');
    if(speech&&speech.textContent!==info.text)speech.textContent=info.text;
    for(const item of guide.querySelectorAll('[data-converter-guide-step]')){
      const n=Number(item.dataset.converterGuideStep);
      item.dataset.state=n===info.stage?'current':n<info.stage?'done':'next';
      if(n===info.stage)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');
    }
  }
  function draw(){
    drawGuide();
    const sources=[...new Set(entries.map(entry=>entry.input))];
    const outputs=[...new Set(entries.map(entry=>entry.output))];
    const selected=entries.length?(outputs.length===1?outputs[0]:''):preferred;
    source.textContent=sources.length?sources.map(formatName).join(' · '):translateLabel('ตรวจจากไฟล์อัตโนมัติ');
    support.textContent=translateLabel(sources.includes('rar')
      ?`RAR → ZIP ในเบราว์เซอร์ · รองรับ RAR ไฟล์เดียว ไม่มีรหัสผ่าน ขนาดไม่เกิน ${RAR_MAX_MB} MB`
      :'เปิด SVG หรือ PDF เวกเตอร์จากไฟล์ PLT ใน Illustrator แล้วบันทึกเป็น AI ได้');
    selection.dataset.format=selected;
    selection.textContent=selected?formatName(selected):translateLabel(outputs.length>1?'เลือกแยกตามไฟล์':'เลือกสกุลไฟล์');
    drawOptions();
    queue.hidden=!entries.length;
    submit.disabled=busy||!entries.some(entry=>!entry.blob);
    summary.setAttribute('aria-disabled',String(busy));
    if(busy)picker.open=false;
    list.innerHTML=entries.map((entry,index)=>`<li class="converter-row">
      <div class="converter-name"><strong>${escape(entry.file.name)}</strong>
        <small>${entry.error?escape(entry.error):entry.blob?'พร้อมดาวน์โหลด':Math.ceil(entry.file.size/1024)+' KB'}</small>
      </div>
      <div class="converter-route"><b>${formatName(entry.input)}</b><span aria-hidden="true">→</span>
        ${entries.length>1?`<label><span class="visually-hidden">แปลง ${escape(entry.file.name)} เป็น</span>
        <select data-converter-output="${index}" ${busy?'disabled':''}>${conversionFormats[entry.input].map(format=>`<option value="${format}"${format===entry.output?' selected':''}>${formatName(format)}</option>`).join('')}</select></label>`:`<b>${formatName(entry.output)}</b>`}
      </div>
      <div class="converter-actions">
        ${entry.blob?`<button type="button" class="outline-btn" data-converter-download="${index}">ดาวน์โหลด</button>`:''}
        <button type="button" class="outline-btn" data-converter-remove="${index}" aria-label="เอา ${escape(entry.file.name)} ออกจากรายการ" ${busy?'disabled':''}>ลบ</button>
      </div>
    </li>`).join('');
    pick.disabled=busy;
  }
  function selectOutput(entry,output){
    if(entry.output===output)return;
    entry.output=output;
    entry.blob=null;
    entry.error='';
  }
  function addFiles(files){
    if(busy)return;
    const rejected=[],alternate=[];
    for(const file of files){
      const format=fileFormat(file.name);
      if(!Object.hasOwn(conversionFormats,format)||entries.length>=12){rejected.push(file.name);continue;}
      const outputs=conversionFormats[format];
      if(preferred&&!outputs.includes(preferred))alternate.push(file.name);
      entries.push({file,input:format,output:outputs.includes(preferred)?preferred:outputs[0],blob:null,error:''});
    }
    rejectedInput=rejected.length>0;
    checked=Boolean(preferred)&&!alternate.length;
    status.textContent=[
      rejected.length?'ไฟล์ไม่รองรับหรือรายการเกิน 12 ไฟล์: '+rejected.join(', '):'',
      alternate.length?'เลือกปลายทางที่รองรับให้กับ '+alternate.join(', '):'',
    ].filter(Boolean).join(' · ');
    draw();
  }
  bindFileDrop(root,{zone:drop,input,pick,enabled:()=>!busy,onFiles:addFiles});
  summary.addEventListener('click',ev=>{if(busy)ev.preventDefault();});
  picker.addEventListener('toggle',()=>{
    if(!picker.open&&search.value){search.value='';drawOptions();}
  });
  search.addEventListener('input',drawOptions);
  picker.addEventListener('keydown',ev=>{
    if(ev.key!=='Escape'||!picker.open)return;
    ev.preventDefault();
    picker.open=false;summary.focus();
  });
  root.addEventListener('click',ev=>{
    if(!picker.contains(ev.target)&&picker.open)picker.open=false;
  });
  options.addEventListener('click',ev=>{
    const button=ev.target.closest('[data-batch-format]');
    if(!button||busy)return;
    preferred=button.dataset.batchFormat;checked=true;
    entries.forEach(entry=>selectOutput(entry,preferred));
    search.value='';picker.open=false;status.textContent='';
    draw();
    summary.focus();
  });
  list.addEventListener('change',ev=>{
    const select=ev.target;
    if(!select.matches('[data-converter-output]')||busy)return;
    selectOutput(entries[Number(select.dataset.converterOutput)],select.value);checked=true;
    status.textContent='';
    draw();
    list.querySelector(`[data-converter-output="${select.dataset.converterOutput}"]`)?.focus();
  });
  list.addEventListener('click',ev=>{
    const button=ev.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-converter-remove')&&!busy){
      entries.splice(Number(button.dataset.converterRemove),1);rejectedInput=false;
      status.textContent='';draw();pick.focus();return;
    }
    if(button.hasAttribute('data-converter-download')){
      const entry=entries[Number(button.dataset.converterDownload)];
      if(entry?.blob)downloadBlob(entry.blob,entry.file.name.replace(/\.[^.]+$/,'')+'-converted.'+entry.output);
    }
  });
  submit.addEventListener('click',async()=>{
    if(busy)return;
    busy=true;status.textContent='กำลังแปลงไฟล์…';draw();
    for(const entry of entries){
      if(entry.blob)continue;
      try{entry.blob=await convertProductionFile(entry.file,entry.output);entry.error='';}
      catch(error){entry.error=error.message||'แปลงไฟล์นี้ไม่สำเร็จ';}
    }
    busy=false;
    status.textContent=`แปลงสำเร็จ ${entries.filter(entry=>entry.blob).length} จาก ${entries.length} ไฟล์`;
    draw();
  });
  draw();
}
