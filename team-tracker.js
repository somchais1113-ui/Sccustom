const storagePrefix='sccustom-tracker-key:';

export function trackerRecord(job,product){
  const item=(v,max)=>{
    if(typeof v!=='string'||!v.trim()||v.length>max||/[\u0000-\u001f\u007f]/.test(v)||/^[=+@-]/.test(v.trim()))return '';
    return v.trim();
  };
  if(!job||!product||!/^ART-20\d{2}-\d{6}$/.test(job.id||''))return null;
  const representative=item(job.representative,80),brand=item(product.brand,60),model=item(product.model,60);
  if(!representative||!brand||!model)return null;
  return {jobId:job.id,representative,brand,model};
}
export function trackerEndpoint(value){
  try{
    const u=new URL(value);
    return u.protocol==='https:'&&u.hostname==='script.google.com'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&/^\/macros\/s\/[\w-]+\/exec$/.test(u.pathname)?u.href:'';
  }catch{return '';}
}
function token(bytes,cryptoApi){
  return Array.from(cryptoApi.getRandomValues(new Uint8Array(bytes)),v=>v.toString(16).padStart(2,'0')).join('');
}
export function trackerWriteKey(jobId,storage,cryptoApi){
  const id=storagePrefix+jobId;
  const existing=storage.getItem(id);
  if(existing&&/^[a-f0-9]{64}$/.test(existing))return existing;
  const key=token(32,cryptoApi);
  storage.setItem(id,key);
  return key;
}
export function trackerReplyMatches(evt,nonce){
  const u=String(evt.origin||'');
  return /^https:\/\/(?:script\.google\.com|[a-z0-9-]+-script\.googleusercontent\.com|script\.googleusercontent\.com)$/.test(u)
    &&evt.data?.type==='sccustom.team-tracker'&&evt.data?.nonce===nonce&&typeof evt.data.ok==='boolean';
}
export function submitTrackerDraft(job,product,config){
  const url=trackerEndpoint(config),record=trackerRecord(job,product);
  if(!url||!record)return Promise.resolve(false);
  const key=trackerWriteKey(record.jobId,localStorage,crypto),nonce=token(16,crypto);
  return new Promise(resolve=>{
    const iframe=document.createElement('iframe');
    iframe.name='sccustomTracker_'+nonce;
    iframe.hidden=true;
    iframe.title='SCCUSTOM team tracker';
    const form=document.createElement('form');
    form.method='POST';form.action=url;form.target=iframe.name;form.hidden=true;
    const field=document.createElement('input');
    field.name='payload';field.value=JSON.stringify({...record,key,nonce});form.append(field);
    const listen=e=>{if(trackerReplyMatches(e,nonce))finish(e.data.ok);};
    function finish(ok){clearTimeout(timeout);window.removeEventListener('message',listen);form.remove();iframe.remove();resolve(ok);}
    const timeout=setTimeout(()=>finish(false),12000);
    window.addEventListener('message',listen);
    document.body.append(iframe,form);
    form.submit();
  });
}
