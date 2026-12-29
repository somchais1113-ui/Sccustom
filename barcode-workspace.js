/* First-party Barcodezy warm workspace. No product data, credentials or tokens cross origins. */
const ORIGIN="https://barcodezyofficial.vercel.app";
const NAME="SCBarcodezyCompanyWorkspace";
let peer=null,nonce="",ready=false,connected=false,pending=null,handshake=null;
const validPeer=()=>!!peer&&!peer.closed;
export const barcodezyReady=()=>validPeer()&&ready;
export function guestBarcodeUrl(mode="single"){return ORIGIN+"/barcode.html?workspace=guest"+(mode==="batch"?"&mode=batch":"");}
function status(){if(typeof window!=="undefined"&&typeof window.dispatchEvent==="function"&&typeof CustomEvent==="function")window.dispatchEvent(new CustomEvent("scbarcodezy:status",{detail:{ready:barcodezyReady()}}));}
function send(action,mode){if(validPeer()&&nonce)peer.postMessage({type:"SCB_HUB_COMMAND",action,mode,nonce},ORIGIN);}
function handshakeStart(){clearInterval(handshake);let attempts=0;send("hello");handshake=setInterval(()=>{if(!validPeer()||connected||++attempts>40){clearInterval(handshake);handshake=null;return;}send("hello");},250);}
export function warmBarcodezy(){if(typeof document==="undefined"||document.querySelector("[data-scb-preconnect]"))return;const l=document.createElement?.("link");if(!l?.setAttribute||!document.head?.append)return;l.rel="preconnect";l.href=ORIGIN;l.setAttribute("data-scb-preconnect","");document.head.append(l);}
export function openCompanyBarcode(action="master",mode="single"){
 if(typeof window==="undefined"||typeof window.open!=="function"||!["master","barcode"].includes(action))return false;
 mode=mode==="batch"?"batch":"single";pending={action,mode};
 if(!validPeer()){
  nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");connected=false;ready=false;
  const url=ORIGIN+"/?workspace=direct-company-pilot&hub=sccustom"+(action==="barcode"?"&open=barcode&mode="+mode:"");
  peer=window.open(url,NAME);if(!peer){pending=null;status();return false;}handshakeStart();
 }else{if(connected){send(action,mode);pending=null;}else handshakeStart();}
 try{peer.focus();}catch{}status();return true;
}
export function disconnectBarcodezy(){if(validPeer()&&connected)send("signout");clearInterval(handshake);handshake=null;peer=null;nonce="";connected=false;ready=false;pending=null;status();}
if(typeof window!=="undefined"&&typeof window.addEventListener==="function"){
 window.addEventListener("message",e=>{
  if(e.origin!==ORIGIN||e.source!==peer||e.data?.type!=="SCB_HUB_STATUS"||e.data.nonce!==nonce||typeof e.data.ready!=="boolean"||Object.keys(e.data).length!==3)return;
  connected=true;ready=e.data.ready;clearInterval(handshake);handshake=null;status();
  if(pending){const next=pending;pending=null;send(next.action,next.mode);}
 });
 window.addEventListener("focus",()=>{if(validPeer())send("hello");else if(ready){ready=false;connected=false;status();}});
}
