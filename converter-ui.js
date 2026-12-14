import {conversionFormats,convertProductionFile,fileFormat} from './file-converter.js';
import {escapeHtml as escape} from './data.js';
import {downloadBlob} from './exporter.js';
import {translateLabel} from './i18n.js?v=20261214-converter02';

const formatGroups=[
  {label:'เวกเตอร์',formats:['svg','pdf']},
  {label:'ภาพ',formats:['png','jpg','webp']},
];
const formatNames={svg:'SVG',pdf:'PDF',png:'PNG',jpg:'JPEG',webp:'WebP',plt:'PLT',hpgl:'HPGL'};
const formatName=format=>formatNames[format]||format.toUpperCase();
const uploadIcon='<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 16v4h18v-4M12 16V4m-5 5 5-5 5 5"/></svg>';

export function converterPage(){
  return `<main class="content-page converter-page" data-file-converter>
    <div class="page-hero"><div><h1>แปลงไฟล์</h1></div></div>
    <section class="panel converter-workspace" aria-label="เลือกและแปลงไฟล์">
      <div class="converter-drop" data-converter-drop>
        <span class="converter-upload-icon">${uploadIcon}</span>
        <strong>ลากไฟล์มาวางที่นี่</strong>
        <button type="button" class="outline-btn converter-pick" data-converter-pick>เลือกไฟล์จากเครื่อง</button>
        <input type="file" id="converter-files" hidden accept=".plt,.hpgl,.svg,.png,.jpg,.jpeg,.webp" multiple>
        <small>PLT · HPGL · SVG · PNG · JPEG · WebP</small>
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
    <p class="converter-support">เปิด SVG หรือ PDF เวกเตอร์จากไฟล์ PLT ใน Illustrator แล้วบันทึกเป็น AI ได้</p>
    <div class="logo-drop-overlay" data-converter-overlay aria-hidden="true">
      <div class="logo-drop-orbit"><span></span><span></span><span class="logo-drop-mark">${uploadIcon}</span></div>
      <strong>ปล่อยไฟล์เพื่อเพิ่มในรายการ</strong>
    </div>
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
  const overlay=root.querySelector('[data-converter-overlay]');
  const source=root.querySelector('[data-converter-source]');
  const picker=root.querySelector('[data-converter-picker]');
  const summary=picker.querySelector('summary');
  const selection=root.querySelector('[data-converter-selection]');
  const search=root.querySelector('[data-converter-search]');
  const options=root.querySelector('[data-converter-options]');
  const entries=[];
  let busy=false,dragDepth=0,preferred='';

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
  function draw(){
    const sources=[...new Set(entries.map(entry=>entry.input))];
    const outputs=[...new Set(entries.map(entry=>entry.output))];
    const selected=entries.length?(outputs.length===1?outputs[0]:''):preferred;
    source.textContent=sources.length?sources.map(formatName).join(' · '):translateLabel('ตรวจจากไฟล์อัตโนมัติ');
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
    status.textContent=[
      rejected.length?'ไฟล์ไม่รองรับหรือรายการเกิน 12 ไฟล์: '+rejected.join(', '):'',
      alternate.length?'เลือกปลายทางที่รองรับให้กับ '+alternate.join(', '):'',
    ].filter(Boolean).join(' · ');
    draw();
  }
  function showDrop(active){
    drop.classList.toggle('is-dragging',active);
    overlay.classList.toggle('is-active',active);
  }
  const isFileDrag=ev=>Array.from(ev.dataTransfer?.types||[]).includes('Files');
  root.addEventListener('dragenter',ev=>{
    if(!isFileDrag(ev))return;
    ev.preventDefault();
    if(!busy){dragDepth++;showDrop(true);}
  });
  root.addEventListener('dragover',ev=>{
    if(!isFileDrag(ev))return;
    ev.preventDefault();
    ev.dataTransfer.dropEffect=busy?'none':'copy';
  });
  root.addEventListener('dragleave',()=>{
    dragDepth=Math.max(0,dragDepth-1);
    if(!dragDepth)showDrop(false);
  });
  root.addEventListener('drop',ev=>{
    if(!isFileDrag(ev)&&!ev.dataTransfer?.files.length)return;
    ev.preventDefault();
    dragDepth=0;showDrop(false);
    addFiles(ev.dataTransfer.files);
  });
  pick.addEventListener('click',()=>input.click());
  input.addEventListener('change',()=>{
    addFiles(input.files);
    input.value='';
  });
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
    preferred=button.dataset.batchFormat;
    entries.forEach(entry=>selectOutput(entry,preferred));
    search.value='';picker.open=false;status.textContent='';
    draw();
    summary.focus();
  });
  list.addEventListener('change',ev=>{
    const select=ev.target;
    if(!select.matches('[data-converter-output]')||busy)return;
    selectOutput(entries[Number(select.dataset.converterOutput)],select.value);
    status.textContent='';
    draw();
    list.querySelector(`[data-converter-output="${select.dataset.converterOutput}"]`)?.focus();
  });
  list.addEventListener('click',ev=>{
    const button=ev.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-converter-remove')&&!busy){
      entries.splice(Number(button.dataset.converterRemove),1);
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
