export const uploadIcon='<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 16v4h18v-4M12 16V4m-5 5 5-5 5 5"/></svg>';

export function fileDropOverlay(message){
  return `<div class="logo-drop-overlay" data-file-drop-overlay aria-hidden="true">
    <div class="logo-drop-orbit"><span></span><span></span><span class="logo-drop-mark">${uploadIcon}</span></div>
    <strong>${message}</strong>
  </div>`;
}

export function bindFileDrop(root,{zone,input,pick,enabled=()=>true,onFiles}){
  const overlay=root.querySelector('[data-file-drop-overlay]');
  let depth=0;
  const showDrop=active=>{
    zone.classList.toggle('is-dragging',active);
    overlay.classList.toggle('is-active',active);
  };
  const isFileDrag=event=>Array.from(event.dataTransfer?.types||[]).includes('Files');
  root.addEventListener('dragenter',event=>{
    if(!isFileDrag(event))return;
    event.preventDefault();
    if(enabled()){depth++;showDrop(true);}
  });
  root.addEventListener('dragover',event=>{
    if(!isFileDrag(event))return;
    event.preventDefault();
    event.dataTransfer.dropEffect=enabled()?'copy':'none';
  });
  root.addEventListener('dragleave',()=>{
    depth=Math.max(0,depth-1);
    if(!depth)showDrop(false);
  });
  root.addEventListener('drop',event=>{
    if(!isFileDrag(event)&&!event.dataTransfer?.files?.length)return;
    event.preventDefault();
    depth=0;showDrop(false);
    if(enabled())onFiles(Array.from(event.dataTransfer.files),event);
  });
  pick.addEventListener('click',()=>input.click());
  input.addEventListener('change',()=>{
    if(enabled())onFiles(Array.from(input.files));
    input.value='';
  });
}
