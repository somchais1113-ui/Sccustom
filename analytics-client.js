// Nonblocking operational events for the existing Apps Script API.
// No customer identity, artwork bytes, text content, keystrokes or tracking cookie.
import {createHubClient} from './hub-client.js?v=analytics-pilot-01';
import {HUB_CONFIG} from './config/hub-config.js?v=20261211-session01';
import {googleProfile,restoreHubCredential,restoreProfileCredential} from './profile-auth.js?v=analytics-pilot-01';
const pending=new Map();
let running=false,timer=null,stopped=false;
const QUEUE_KEY='sccustom-operational-events-v1';
function saveQueue(){try{sessionStorage.setItem(QUEUE_KEY,JSON.stringify([...pending.values()]));}catch{}}
try{for(const x of JSON.parse(sessionStorage.getItem(QUEUE_KEY)||'[]').slice(0,100)){
  if(x?.email&&x.event?.id&&Date.parse(x.event.at)>Date.now()-86400000)pending.set(x.event.id,x);
}}catch{}
export function randomAnalyticsId(){return globalThis.crypto?.randomUUID?.()||'';}
export function getAnalyticsJobKey(job){if(!/^[a-f0-9-]{36}$/i.test(job.analyticsJobKey||''))job.analyticsJobKey=randomAnalyticsId();return job.analyticsJobKey;}
function identity(){
  const profile=googleProfile();if(!profile)return null;
  const hub=restoreHubCredential();if(hub)return {token:hub,kind:'hub',email:profile.email};
  const token=restoreProfileCredential();if(!token||!/@dhas\.com$/i.test(profile.email))return null;
  return {token,kind:'profile',email:profile.email};
}
export function resetAnalyticsSession(){pending.clear();saveQueue();clearTimeout(timer);timer=null;stopped=false;}
export function analyticsSnapshot(job,product,method,ready){
  if(!job||!job.analyticsJobKey)return null;
  // Quantities for other studio modes have separate structures and are not inferred.
  const variants=(product?.variants||[]).filter(v=>job.variants?.[v.id]?.enabled),values=variants.map(v=>Number(job.variants[v.id].qty));
  const quantity=['Silkscreen','Engraving'].includes(method)&&variants.length&&values.every(v=>Number.isSafeInteger(v)&&v>=0)?values.reduce((a,b)=>a+b,0):null;
  const plain=(v,n)=>String(v||'').replace(/[^A-Za-z0-9._ -]/g,'').slice(0,n);
  return {jobKey:job.analyticsJobKey,jobId:job.id,revision:Math.max(1,Number(job.revision)||1),brand:plain(job.brandId||product?.brand,80),product:plain(job.productId||product?.id,100),method,quantity,artworkReady:!!ready};
}
export function queueAnalytics(action,snapshot={},extra={},at=new Date()){
  const auth=identity();if(!auth||stopped||pending.size>=100)return false;
  const id=randomAnalyticsId();if(!id)return false;
  pending.set(id,{email:auth.email,event:{id,action,at:at.toISOString(),...snapshot,...extra}});saveQueue();
  if(!timer)timer=setTimeout(()=>{timer=null;void flushAnalytics();},1200);
  return true;
}
export async function flushAnalytics(){
  if(running||stopped)return;
  const auth=identity();if(!auth)return;
  const batch=[...pending.values()].filter(x=>x.email===auth.email).slice(0,20);
  if(!batch.length)return;
  running=true;let client;
  try{
    client=createHubClient({bridgeUrl:HUB_CONFIG.bridgeUrl,timeoutMs:12000});
    const result=await client.request('analytics.record',auth.token,{credentialType:auth.kind,events:batch.map(x=>x.event)});
    for(const id of [...(result.accepted||[]),...(result.duplicates||[])])pending.delete(id);saveQueue();
    if(pending.size&&!timer)timer=setTimeout(()=>{timer=null;void flushAnalytics();},5000);
  }catch{
    // Never block Save/Export; retain bounded pending events for next meaningful action.
    // Old production backend does not implement this action; no aggressive retries.
  }finally{client?.close();running=false;}
}
export async function loadAnalyticsReport({from,to,bu='',brand='',user=''}){
  const token=restoreHubCredential();if(!token)throw Error('ต้องยืนยันสิทธิ์ Admin / Owner ก่อนเปิดรายงาน');
  const client=createHubClient({bridgeUrl:HUB_CONFIG.bridgeUrl,timeoutMs:18000});
  try{return await client.request('analytics.summary',token,{from,to,bu,brand,user});}finally{client.close();}
}

export async function saveReportBU(email,bu){
  const token=restoreHubCredential();if(!token)throw Error('ต้องยืนยันสิทธิ์ Admin / Owner');
  const client=createHubClient({bridgeUrl:HUB_CONFIG.bridgeUrl,timeoutMs:18000});
  try{return await client.request('analytics.bu.save',token,{email,bu});}finally{client.close();}
}
