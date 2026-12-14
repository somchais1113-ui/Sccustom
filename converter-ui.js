import {conversionFormats,convertProductionFile,fileFormat} from './file-converter.js';
import {escapeHtml as escape} from './data.js';
import {downloadBlob} from './exporter.js';

export function converterPage(){
  return `<main class="content-page converter-page" data-file-converter>
    <div class="page-hero"><div><h1>แปลงไฟล์</h1><p>เตรียมไฟล์เวกเตอร์และไฟล์ภาพสำหรับทีมผลิต</p></div></div>
    <section class="panel converter-drop" aria-label="เลือกไฟล์ที่จะแปลง">
      <div><label class="primary-btn converter-pick" for="converter-files">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="M3 17v4h18v-4M12 16V3m-5 5 5-5 5 5"/></svg>
        เลือกไฟล์
      </label>
      <input type="file" id="converter-files" class="visually-hidden" accept=".plt,.hpgl,.svg,.png,.jpg,.jpeg,.webp" multiple>
      <p>หรือลากไฟล์มาวางที่นี่</p></div>
      <dl class="converter-formats">
        <div><dt>PLT / HPGL</dt><dd>SVG · PDF เวกเตอร์ · PNG</dd></div>
        <div><dt>SVG / PNG / JPEG / WebP</dt><dd>เลือกรูปแบบภาพปลายทาง</dd></div>
      </dl>
    </section>
    <section class="panel converter-queue" aria-labelledby="conversion-heading" hidden>
      <div class="converter-queue-heading"><h2 id="conversion-heading">ไฟล์ที่เลือก</h2><button type="button" class="primary-btn" data-convert-all>แปลงไฟล์</button></div>
      <ul data-converter-list></ul>
    </section>
    <p class="converter-status" data-converter-status role="status"></p>
    <p class="converter-support">PLT เป็นเส้นเวกเตอร์ขาวดำตามสเกลพล็อตเตอร์ เปิด SVG หรือ PDF ใน Illustrator แล้วบันทึกเป็น AI ได้</p>
  </main>`;
}

export function bindConverter(root){
  if(!root)return;
  const list=root.querySelector('[data-converter-list]');
  const queue=root.querySelector('.converter-queue');
  const submit=root.querySelector('[data-convert-all]');
  const status=root.querySelector('[data-converter-status]');
  const input=root.querySelector('#converter-files');
  const drop=root.querySelector('.converter-drop');
  const entries=[];
  let busy=false;

  function draw(){
    queue.hidden=!entries.length;
    submit.disabled=busy||!entries.some(entry=>!entry.blob);
    list.innerHTML=entries.map((entry,index)=>`<li class="converter-row">
      <div class="converter-name"><strong>${escape(entry.file.name)}</strong>
        <small>${entry.error?escape(entry.error):entry.blob?'พร้อมดาวน์โหลด':Math.ceil(entry.file.size/1024)+' KB'}</small>
      </div>
      <div class="converter-route"><b>${entry.input.toUpperCase()}</b><span aria-hidden="true">→</span>
        <label><span class="visually-hidden">แปลง ${escape(entry.file.name)} เป็น</span>
        <select data-converter-output="${index}" ${busy?'disabled':''}>${conversionFormats[entry.input].map(format=>`<option value="${format}"${format===entry.output?' selected':''}>${format.toUpperCase()}</option>`).join('')}</select></label>
      </div>
      <div class="converter-actions">
        ${entry.blob?`<button type="button" class="outline-btn" data-converter-download="${index}">ดาวน์โหลด</button>`:''}
        <button type="button" class="outline-btn" data-converter-remove="${index}" aria-label="เอา ${escape(entry.file.name)} ออกจากรายการ" ${busy?'disabled':''}>ลบ</button>
      </div>
    </li>`).join('');
  }
  function addFiles(files){
    if(busy)return;
    const rejected=[];
    for(const file of files){
      const format=fileFormat(file.name);
      if(!Object.hasOwn(conversionFormats,format)||entries.length>=12){rejected.push(file.name);continue;}
      entries.push({file,input:format,output:conversionFormats[format][0],blob:null,error:''});
    }
    status.textContent=rejected.length?'ไม่สามารถเพิ่มไฟล์ที่ไม่รองรับหรือเกิน 12 ไฟล์: '+rejected.join(', '):'';
    draw();
  }
  input.addEventListener('change',()=>{
    addFiles(input.files);
    input.value='';
  });
  for(const event of ['dragover','dragleave','drop']){
    drop.addEventListener(event,ev=>{
      ev.preventDefault();
      drop.classList.toggle('is-dragging',event==='dragover');
      if(event==='drop'&&ev.dataTransfer?.files)addFiles(ev.dataTransfer.files);
    });
  }
  list.addEventListener('change',ev=>{
    const input=ev.target;
    if(!input.matches('[data-converter-output]')||busy)return;
    const entry=entries[Number(input.dataset.converterOutput)];
    entry.output=input.value;entry.blob=null;entry.error='';
    draw();
    list.querySelector(`[data-converter-output="${input.dataset.converterOutput}"]`)?.focus();
  });
  list.addEventListener('click',ev=>{
    const button=ev.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-converter-remove')&&!busy){
      entries.splice(Number(button.dataset.converterRemove),1);draw();return;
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
}
