// Persistent, independent of the artwork editor's re-render cycle.
const COPY={
  th:{heading:'สร้างสรรค์งานพิมพ์',pause:'หยุดแถบเลื่อน',play:'เล่นแถบเลื่อน',workflow:'ขั้นตอนสร้าง Artwork',
    items:['อัปโหลดโลโก้','จัดวางข้อความ','โลโก้ + ข้อความ','Silkscreen','Laser Engraving','ออกแบบ Sleeve','แปลงไฟล์'],
    steps:['เลือกสินค้า และใส่ข้อมูล','จัดวางและปรับสีอาร์ตเวิร์ค','สรุปสีและจำนวนสั่งผลิต','ตรวจแบบ / ส่งออก'],
    compact:['สินค้า','จัดแบบ','สรุปสี','ส่งออก']},
  en:{heading:'Customize your artwork',pause:'Pause scrolling',play:'Resume scrolling',workflow:'Artwork workflow',
    items:['Upload logo','Add text','Logo + text','Silkscreen','Laser engraving','Sleeve design','File conversion'],
    steps:['Select product & details','Place & colour artwork','Confirm colours & quantities','Review & export'],
    compact:['Product','Artwork','Quantities','Export']}
};
const SYMBOLS=['upload','text','pen','sticker','pen','bag','convert'];
const STAGES=[1,3,2,4];

export function dockMarkup(language,icon){
  const copy=COPY[language==='th'?'th':'en'];
  const group=copy.items.map((label,i)=>'<span class="dock-item"><span class="dock-item-icon" aria-hidden="true">'+
    (SYMBOLS[i]==='text'?'<b class="dock-text-icon">T</b>':icon(SYMBOLS[i],18))+'</span><span>'+label+'</span></span>').join('');
  return '<div class="dock-ticker"><div class="dock-heading">'+copy.heading+
    '</div><div class="dock-window" tabindex="0" role="group" aria-label="'+copy.heading+'"><div class="dock-track">'+
    '<div class="dock-group">'+group+'</div><div class="dock-group" aria-hidden="true">'+group+'</div></div></div>'+
    '<button type="button" class="dock-pause" data-dock-pause aria-label="'+copy.pause+'" title="'+copy.pause+'" aria-pressed="false"><span aria-hidden="true" class="dock-pause-symbol">Ⅱ</span></button></div>'+
    '<nav class="dock-steps" aria-label="'+copy.workflow+'">'+STAGES.map((stage,i)=>
      '<button type="button" data-dock-step="'+stage+'" aria-label="'+copy.steps[i]+'" title="'+copy.steps[i]+'"><span class="dock-number">'+(i+1)+
      '</span><span class="dock-step-full">'+copy.steps[i]+'</span><span class="dock-step-short" aria-hidden="true">'+copy.compact[i]+'</span></button>'
    ).join('')+'</nav>';
}

export function syncWorkspaceDock(root,{language,view,step,modal,icon,onStep}){
  if(!root)return;
  const locale=language==='th'?'th':'en';
  const copy=COPY[locale];
  const syncPause=()=>{
    const paused=root.dataset.paused==='true';
    const button=root.querySelector('[data-dock-pause]');
    if(!button)return;
    button.setAttribute('aria-pressed',String(paused));
    button.setAttribute('aria-label',paused?copy.play:copy.pause);
    button.title=paused?copy.play:copy.pause;
    button.querySelector('.dock-pause-symbol').textContent=paused?'▶':'Ⅱ';
  };
  // Change the markup only when language changes, never on navigation or edits.
  if(root.dataset.locale!==locale){
    root.innerHTML=dockMarkup(locale,icon);
    root.dataset.locale=locale;
    syncPause();
  }
  root.onclick=event=>{
    const pause=event.target.closest('[data-dock-pause]');
    if(pause){
      root.dataset.paused=String(root.dataset.paused!=='true');
      syncPause();
      return;
    }
    const target=event.target.closest('[data-dock-step]');
    if(target&&!root.inert&&STAGES.includes(Number(target.dataset.dockStep)))onStep(Number(target.dataset.dockStep));
  };
  for(const button of root.querySelectorAll('[data-dock-step]')){
    const active=view==='editor'&&Number(button.dataset.dockStep)===step;
    button.classList.toggle('is-current',active);
    if(active)button.setAttribute('aria-current','step');
    else button.removeAttribute('aria-current');
  }
  root.inert=Boolean(modal);
  root.hidden=false;
}

