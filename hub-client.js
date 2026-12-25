// SCCUSTOM Central Hub — cross-origin iframe transport.
// Never write Google tokens to localStorage, URL, console, or logs.
export const HUB_CHANNEL='sccustom.hub.v1';
export const HUB_READ_ACTIONS=Object.freeze(['auth.me','system.health','jobs.list','jobs.get','revisions.list','analytics.summary','analytics.demo']);
export const HUB_ADMIN_ACTIONS=Object.freeze(['members.list','members.save','analytics.bu.save']);
export const HUB_EVENT_ACTIONS=Object.freeze(['analytics.record','analytics.check']);
export function validBridgeUrl(url) {
  try {
    const u=new URL(url);
    return u.protocol==='https:' && u.hostname==='script.google.com' &&
      /^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(u.pathname) &&
      !u.search && !u.hash && !u.username && !u.password && !u.port;
  } catch { return false; }
}
export function trustedBridgeOrigin(origin) {
  try {
    const u=new URL(origin);
    return u.protocol==='https:' && u.pathname==='/' && !u.search && !u.hash &&
      (u.hostname==='script.google.com' ||
       u.hostname==='script.googleusercontent.com' ||
       /^[a-z0-9-]+-script\.googleusercontent\.com$/.test(u.hostname));
  } catch { return false; }
}
export function createHubClient({bridgeUrl,windowRef=window,documentRef=document,timeoutMs=18000}={}) {
  if(!validBridgeUrl(bridgeUrl)) throw Error('Central Hub URL ยังไม่ได้ตั้งค่า');
  let closed=false, readyOrigin='', readyWindow=null, readyTimer, rejectReady;
  const pending=new Map();
  const frame=documentRef.createElement('iframe');
  frame.title='SCCUSTOM Central Hub authenticated RPC';
  frame.setAttribute('aria-hidden','true');
  frame.hidden=true;
  // The bridge is a public transport; identity is verified by Google ID token.
  // On supporting browsers, an isolated iframe avoids multi-account cookie redirects.
  frame.setAttribute('credentialless','');
  frame.referrerPolicy='no-referrer';
  // Apps Script wraps the actual HtmlService page in nested sandbox frames.
  // Only accept a source descended from this exact iframe, with a Google origin.
  function belongsToFrame(source){
    try{for(let i=0;i<8&&source;i++){
      if(source===frame.contentWindow)return true;
      const parent=source.parent;if(parent===source)return false;source=parent;
    }}catch{}
    return false;
  }
  const ready=new Promise((resolve,reject)=>{
    rejectReady=reject;
    readyTimer=setTimeout(()=>reject(Error('Central Hub ไม่ตอบสนอง กรุณาตรวจสอบ Deployment และบัญชี Google')),timeoutMs);
    function handler(event) {
      if(closed || !belongsToFrame(event.source) ||
        !trustedBridgeOrigin(event.origin) || !event.data ||
        event.data.channel!==HUB_CHANNEL) return;
      if(event.data.type==='ready'){
        if(readyOrigin) return;
        readyOrigin=event.origin;readyWindow=event.source;
        clearTimeout(readyTimer);
        resolve(true);
        return;
      }
      if(event.data.type==='response' && readyOrigin===event.origin && readyWindow===event.source &&
         typeof event.data.id==='string' && pending.has(event.data.id)){
        const request=pending.get(event.data.id);
        pending.delete(event.data.id);
        clearTimeout(request.timer);
        if(event.data.result?.ok===true) request.resolve(event.data.result.data);
        else { const error=Error(event.data.result?.error?.message || 'Central Hub error'); error.code=event.data.result?.error?.code||'UNKNOWN'; request.reject(error); }
      }
    }
    windowRef.addEventListener('message',handler);
    frame._hubListener=handler;
  });
  // Allow callers to display readiness without an unhandled rejection before sign-in.
  void ready.catch(()=>{});
  frame.src=bridgeUrl;
  documentRef.body.append(frame);
  function makeRequestId(){
    const c=windowRef.crypto;
    if(c?.randomUUID)return c.randomUUID();
    if(!c?.getRandomValues)throw Error('Secure random numbers not available');
    return Array.from(c.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
  }
  return {
    whenReady:()=>ready,
    async request(action,idToken,payload={}){
      if(closed)throw Error('Hub connection closed');
      if(!HUB_READ_ACTIONS.includes(action)&&!HUB_ADMIN_ACTIONS.includes(action)&&!HUB_EVENT_ACTIONS.includes(action))throw Error('Action not available');
      if(typeof idToken!=='string'||!idToken)throw Error('กรุณา Sign in with Google');
      await ready;
      if(closed)throw Error('Hub connection closed');
      const id=makeRequestId();
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{
          pending.delete(id);reject(Error('Central Hub request timed out'));
        },timeoutMs);
        pending.set(id,{resolve,reject,timer});
        // Target the verified iframe origin; never '*' for a credential-bearing message.
        readyWindow.postMessage({channel:HUB_CHANNEL,type:'request',id,
          action,idToken,payload},readyOrigin);
      });
    },
    close(){
      if(closed)return;
      closed=true;
      clearTimeout(readyTimer);
      rejectReady(Error('Hub connection closed'));
      windowRef.removeEventListener('message',frame._hubListener);
      pending.forEach(x=>{clearTimeout(x.timer);x.reject(Error('Hub connection closed'));});
      pending.clear();frame.remove();
    }
  };
}

