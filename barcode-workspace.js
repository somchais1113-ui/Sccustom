import {createCompanyGateway} from './company-gateway-client.js';
import {COMPANY_SSO_PILOT_URL,COMPANY_SSO_OWNER_HASH} from './company-sso-config.js';
/* First-party Barcodezy warm workspace. No product data, credentials or tokens cross origins. */
const QA_ORIGIN="https://sccustom-git-feat-company-single-login-pilot-somchai-work.vercel.app";
const QA_ENGINE_ORIGIN="https://barcodezyofficial-git-feat-company-sso-gate-0db495-somchai-work.vercel.app";
const ORIGIN=typeof window!=="undefined"&&window.location?.origin===QA_ORIGIN&&!!COMPANY_SSO_PILOT_URL?QA_ENGINE_ORIGIN:"https://barcodezyofficial.vercel.app";
const NAME="SCBarcodezyCompanyWorkspace";
const SSO_NAME="SCBarcodezyCompanySsoWorkspace";
const pilotRequested=typeof window!=="undefined"&&new URLSearchParams(window.location?.search||"").get("barcodeSso")==="pilot";
// Only route the configured Owner into production SSO. This hash is not an authentication credential.
const production=typeof window!=="undefined"&&window.location?.origin==="https://sccustom.vercel.app"&&/^[a-f0-9]{64}$/.test(COMPANY_SSO_OWNER_HASH);
const normalizeEmail=email=>String(email||"").trim().toLowerCase();
let matchedOwner="";
export async function prepareCompanySsoIdentity(email){
 const normalized=normalizeEmail(email);
 if(!production||!normalized.endsWith("@dhas.com")||!globalThis.crypto?.subtle)return false;
 if(normalized===matchedOwner)return true;
 try{const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(normalized));if(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join("")===COMPANY_SSO_OWNER_HASH){matchedOwner=normalized;return true;}}catch{}
 return false;
}
export const companySsoEnabled=(email="")=>!!COMPANY_SSO_PILOT_URL&&(production?!!matchedOwner&&normalizeEmail(email)===matchedOwner:pilotRequested&&!COMPANY_SSO_OWNER_HASH);
let ssoMode=false,ssoCanManage=false,ssoClient=null,ssoGetter=null,ssoTicket=null,ssoFlight=null,ssoEpoch=0,ssoLastDelivery=0,ssoState="idle";
export const barcodezyCanManage=()=>ssoMode&&ssoCanManage;
export const barcodezySsoState=()=>ssoState;
let peer=null,nonce="",ready=false,connected=false,pending=null,handshake=null;
const validPeer=()=>!!peer&&!peer.closed;
export const barcodezyReady=()=>validPeer()&&ready;
export function guestBarcodeUrl(mode="single"){return ORIGIN+"/barcode.html?workspace=guest"+(mode==="batch"?"&mode=batch":"");}
function status(){if(typeof window!=="undefined"&&typeof window.dispatchEvent==="function"&&typeof CustomEvent==="function")window.dispatchEvent(new CustomEvent("scbarcodezy:status",{detail:{ready:barcodezyReady(),canManage:barcodezyCanManage(),state:ssoState}}));}
function send(action,mode){if(validPeer()&&nonce)peer.postMessage({type:"SCB_HUB_COMMAND",action,mode,nonce},ORIGIN);}
function deliverTicket(){
 if(!ssoMode||!validPeer()||!connected||!ssoTicket)return;
 if(ssoTicket.expiresAt<=Date.now()+1000){ssoTicket=null;void issueSsoTicket();return;}
 const ticket=ssoTicket.ticket;ssoTicket=null;ssoLastDelivery=Date.now();peer.postMessage({type:"SCB_HUB_COMMAND",action:"sso.ticket",nonce,ticket},ORIGIN);
}
async function issueSsoTicket(){
 if(!ssoMode||ssoFlight||ready)return ssoFlight;
 if(ssoTicket&&ssoTicket.expiresAt>Date.now()+1000){deliverTicket();return;}
 if(ssoLastDelivery&&Date.now()-ssoLastDelivery<12000)return;
 const e=ssoEpoch;ssoState="loading";status();
 const flight=(async()=>{try{
  const idToken=ssoGetter?.();if(!idToken)throw Error("Company Google Login required");
  if(!ssoClient)ssoClient=createCompanyGateway({bridgeUrl:COMPANY_SSO_PILOT_URL});
  const data=await ssoClient.request("auth.ticket",{idToken});if(e!==ssoEpoch)return;
  if(!/^[a-f0-9]{64}$/.test(data.ticket||"")||!Number.isFinite(data.expiresAt)||data.expiresAt<=Date.now())throw Error("Invalid ticket");
  ssoCanManage=data.canManage===true;ssoTicket={ticket:data.ticket,expiresAt:data.expiresAt};ssoState="permitted";status();deliverTicket();
 }catch(err){if(e===ssoEpoch){ssoCanManage=false;ssoState=err.code==="FORBIDDEN"?"public":"unavailable";status();if(validPeer()&&connected)peer.postMessage({type:"SCB_HUB_COMMAND",action:"sso.denied",nonce,reason:ssoState},ORIGIN);}}})();
 ssoFlight=flight;try{await flight;}finally{if(e===ssoEpoch)ssoFlight=null;}
}
export function beginCompanySso(tokenGetter,email=""){
 if(!companySsoEnabled(email)||typeof tokenGetter!=="function")return false;
 if(!ssoMode){disconnectBarcodezy();ssoMode=true;}
 // Authorize silently on login/refresh; never create or focus a tool tab here.
 ssoGetter=tokenGetter;void issueSsoTicket();return true;
}
function handshakeStart(){clearInterval(handshake);let attempts=0;send("hello");handshake=setInterval(()=>{if(!validPeer()||connected||++attempts>40){clearInterval(handshake);handshake=null;return;}send("hello");},250);}
export function warmBarcodezy(){if(typeof document==="undefined"||document.querySelector("[data-scb-preconnect]"))return;const l=document.createElement?.("link");if(!l?.setAttribute||!document.head?.append)return;l.rel="preconnect";l.href=ORIGIN;l.setAttribute("data-scb-preconnect","");document.head.append(l);}
export function openCompanyBarcode(action="master",mode="single"){
 if(typeof window==="undefined"||typeof window.open!=="function"||!["master","barcode"].includes(action))return false;
 mode=mode==="batch"?"batch":"single";pending={action,mode};
 if(!validPeer()){
  nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");connected=false;ready=false;
  if(ssoMode){ssoLastDelivery=0;}
  const url=ORIGIN+"/?workspace=direct-company-pilot&hub=sccustom"+(ssoMode?"&auth=sso":"")+(action==="barcode"?"&open=barcode&mode="+mode:"");
  peer=window.open(url,ssoMode?SSO_NAME:NAME);if(!peer){pending=null;status();return false;}handshakeStart();
 }else{if(connected){send(action,mode);pending=null;deliverTicket();}else handshakeStart();}
 if(ssoMode&&!ready)void issueSsoTicket();
 try{peer.focus();}catch{}status();return true;
}
export function disconnectBarcodezy(){if(validPeer()&&connected)send("signout");clearInterval(handshake);handshake=null;peer=null;nonce="";connected=false;ready=false;pending=null;ssoEpoch++;ssoClient?.close();ssoClient=null;ssoMode=false;ssoCanManage=false;ssoGetter=null;ssoTicket=null;ssoFlight=null;ssoLastDelivery=0;ssoState="idle";status();}
if(typeof window!=="undefined"&&typeof window.addEventListener==="function"){
 window.addEventListener("message",e=>{
  if(e.origin!==ORIGIN||e.source!==peer||e.data?.type!=="SCB_HUB_STATUS"||e.data.nonce!==nonce||typeof e.data.ready!=="boolean"||Object.keys(e.data).length!==3)return;
  connected=true;const wasReady=ready;ready=e.data.ready;clearInterval(handshake);handshake=null;if(ssoMode&&ready)ssoState="ready";else if(ssoMode&&wasReady&&!ready){ssoCanManage=false;ssoState="recheck";}status();deliverTicket();
  if(pending){const next=pending;pending=null;send(next.action,next.mode);}
 });
 window.addEventListener("focus",()=>{if(validPeer())send("hello");else if(ready){ready=false;connected=false;status();}});
}
