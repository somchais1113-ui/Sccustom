import {folderGeometry,pocketPath,holePosition,folderChecks,SURFACES} from './folder-geometry.js?v=folder-cover-geometry-v1';
import {getFolderAsset,dataURL} from './folder-assets.js';
import {zipFile} from './exporter.js';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export const boundsFor=(d,face)=>{if(face==='label')return {x:-d.label.bleed,y:-d.label.bleed,w:d.label.w+2*d.label.bleed,h:d.label.h+2*d.label.bleed};const g=folderGeometry(d,face);return{x:-g.margin,y:-g.margin,w:g.artWidth,h:g.artHeight};};
function technicalDimensions(g,label,width,height,b){
 const pad=Math.max(12,Math.max(width,height)*.035),font=pad*.58;
 const line=(x1,y1,x2,y2)=>`<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="#526477" stroke-width=".45"/>`;
 const h=(x,w,y,anchor,caption)=>line(x,anchor,x,y+2)+line(x+w,anchor,x+w,y+2)+line(x,y,x+w,y)+line(x-1.5,y+1.5,x+1.5,y-1.5)+line(x+w-1.5,y+1.5,x+w+1.5,y-1.5)+`<text x="${x+w/2}" y="${y-2}" text-anchor="middle">${caption}</text>`;
 const v=(x,y,len,anchor)=>line(anchor,y,x-2,y)+line(anchor,y+len,x-2,y+len)+line(x,y,x,y+len)+line(x-1.5,y-1.5,x+1.5,y+1.5)+line(x-1.5,y+len-1.5,x+1.5,y+len+1.5)+`<text transform="translate(${x+font+1} ${y+len/2}) rotate(-90)" text-anchor="middle">${len} mm</text>`;
 const top=b.y-pad;
 return {frame:{x:b.x-pad,y:b.y-3*pad,w:b.w+3*pad,h:b.h+4*pad},markup:`<g data-folder-dimensions pointer-events="none" fill="#526477" font-family="Arial,sans-serif" font-size="${font}">${h(0,width,top-pad,0,width+' mm')}${label?'':g.panels.map(p=>h(p.x,p.w,top,0,p.w+' mm')).join('')}${v(b.x+b.w+pad,0,height,width)}${h(b.x,b.w,b.y+b.h+pad,b.y+b.h,'Artwork '+Number(b.w.toFixed(3))+' mm')}</g>`};
}
export function folderSvg(d,face,assets={},mode='editor',showDimensions=false){
 const g=folderGeometry(d,face),label=face==='label',width=label?d.label.w:g.width,height=label?d.label.h:g.height,b=boundsFor(d,face),proof=mode==='proof'||mode==='surface',surfaceOnly=mode==='surface',editor=mode==='editor',cut=mode==='cut',print=mode==='print';
 const dimensions=editor&&d.guides&&showDimensions?technicalDimensions(g,label,width,height,b):null;
 const frame=dimensions?.frame||(proof?{x:0,y:0,w:width,h:height}:b), mat=d.surfaces[face==='inside'?'inside':'outside'];
 const art=d.art[face].filter(a=>!a.hidden);
 const artNodes=art.map(a=>assets[a.assetId]?`<image href="${e(assets[a.assetId])}" x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" preserveAspectRatio="none" opacity="${(a.opacity??100)/100}" transform="rotate(${a.rotation} ${a.x+a.w/2} ${a.y+a.h/2})" data-folder-object="${e(a.id)}"/>`:'').join('');
 const holes=label?[]:d.components.filter(c=>c.type==='hole').map(c=>({...c,...holePosition(g,c,face)}));
 const pockets=label?[]:d.components.filter(c=>c.type==='pocket'&&c.face===face&&(face!=='inside'||d.innerPocketEnabled!==false));
 const mask=`<mask id="folder-holes"><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="white"/>${holes.map(h=>`<circle cx="${h.x}" cy="${h.y}" r="${h.d/2}" fill="black"/>`).join('')}</mask>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${frame.w}mm" height="${frame.h}mm" viewBox="${frame.x} ${frame.y} ${frame.w} ${frame.h}" role="img" aria-label="${face} folder artwork">
 <defs>${mask}<pattern id="folder-grain" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 1L1 0L2 2L3 1" stroke="#fff" stroke-opacity=".13" stroke-width=".25" fill="none"/></pattern></defs>
 ${!cut?`<g ${!print?'mask="url(#folder-holes)"':''}>${!print?`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${label?d.label.color:mat.color}"/>${!label&&!surfaceOnly&&mat.material==='Duraplast'? `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="url(#folder-grain)"/>`:''}${!label&&face==='outside'?`<rect x="${g.panels[1].x}" width="${g.spine}" height="${height}" fill="${d.surfaces.spine.color}"/>`:''}`:''}
 ${artNodes}${d.text[face]?`<text x="${width*.76}" y="${height*.27}" fill="${label?'#111':'#c9ac6b'}" font-family="sans-serif" font-size="${label?3:8}" text-anchor="middle">${e(d.text[face])}</text>`:''}</g>`:''}
 ${!print&&!surfaceOnly?pockets.map(p=>`<path d="${pocketPath(p)}" data-folder-object="${e(p.id)}" fill="${cut?'none':'#ffffff'}" fill-opacity=".18" stroke="${cut?'#0055bb':'#9fa9b8'}" stroke-width=".4"/>`).join(''):''}
 ${!print&&!surfaceOnly?holes.map(h=>`<circle data-folder-object="${e(h.id)}" cx="${h.x}" cy="${h.y}" r="${h.d/2+(cut?0:h.rim)}" fill="none" stroke="${cut?'#d02c37':h.eyelet==='gold'?'#c3a363':h.eyelet==='black'?'#171717':'#adb3bc'}" stroke-width="${cut?.3:Math.max(.3,h.rim*1.5)}"/>`).join(''):''}
 ${!label&&!print&&!cut&&!surfaceOnly&&face==='inside'&&d.mechanism?`<rect x="${g.panels[1].x+g.spine*.25}" y="18" width="${g.spine*.5}" height="${height-36}" rx="2" fill="#a6a9ad"/>${[.25,.75].map(y=>`<ellipse cx="${g.panels[1].x+g.spine/2}" cy="${height*y}" rx="9" ry="5" fill="none" stroke="#dfe3e8" stroke-width="3"/>`).join('')}`:''}
 ${!label&&!print&&!cut&&face==='outside'&&d.label.enabled?`<rect x="${g.panels[1].x+(g.spine-d.label.w)/2}" y="${d.label.y}" width="${d.label.w}" height="${d.label.h}" fill="${d.label.color}" stroke="#aab2bd" stroke-width=".5"/>${d.art.label.filter(a=>!a.hidden).map(a=>assets[a.assetId]?`<image href="${e(assets[a.assetId])}" x="${g.panels[1].x+(g.spine-d.label.w)/2+a.x}" y="${d.label.y+a.y}" width="${a.w}" height="${a.h}" preserveAspectRatio="none" opacity="${(a.opacity??100)/100}"/>`:'').join('')}`:''}
 ${(editor&&d.guides)||cut?`<g fill="none" stroke-width=".35"><rect x="0" y="0" width="${width}" height="${height}" stroke="#253b52"/><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" stroke="#dc394c" stroke-dasharray="2 1"/>${!label?`<rect x="${-g.wrap}" y="${-g.wrap}" width="${width+2*g.wrap}" height="${height+2*g.wrap}" stroke="#dca231"/>${g.panels.slice(0,2).map(p=>`<path d="M${p.x+p.w} 0V${height} M${p.x+p.w+g.hinge} 0V${height}" stroke="#b8b8b8" stroke-dasharray="2 1"/>`).join('')}`:''}<rect x="3" y="3" width="${Math.max(0,width-6)}" height="${Math.max(0,height-6)}" stroke="#41ab7b" stroke-dasharray="2 1"/></g>`:''}
 ${dimensions?.markup||''}
 </svg>`;
}
export async function folderPackage(d,job,lookup=getFolderAsset){
 const checks=folderChecks(d);
 const files=[],assets={},originalAssets={};
 for(const face of SURFACES)for(const a of d.art[face]){
  if(assets[a.assetId])continue;const value=await lookup(a.assetId);if(!value?.original)throw Error('ไฟล์ต้นฉบับไม่อยู่ในเครื่อง: '+a.name);
  const bytes=new Uint8Array(await value.original.arrayBuffer());
  const digest=await crypto.subtle.digest('SHA-256',bytes),hash=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
  if(hash!==a.assetId)throw Error('Original SHA-256 mismatch: '+a.name);
  const safe=a.name.replace(/[^\p{L}\p{N}._-]/gu,'_').replace(/^\.+/,'_');
  files.push(['originals/'+a.assetId+'-'+safe,bytes]);assets[a.assetId]=await dataURL(value.preview);
  const mime={svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'}[a.format];
  if(mime)originalAssets[a.assetId]=await dataURL(new Blob([bytes],{type:mime}));
 }
 for(const face of SURFACES.filter(f=>f!=='label'||d.label.enabled)){
  files.push([face+'-proof.svg',folderSvg(d,face,assets,'proof')],[face+'-technical-dieline.svg',folderSvg(d,face,{},'cut')]);
  // Original source-resolution SVG is only emitted when every visible asset can be embedded without a proxy.
  const visible=d.art[face].filter(a=>!a.hidden);
  if(visible.length&&visible.every(a=>originalAssets[a.assetId])&&!d.text[face]){
   files.push([face+'-source-layout-REVIEW.svg',folderSvg(d,face,originalAssets,'print')]);
  }
 }
 files.push(['project.json',JSON.stringify({schema:'folder-v08',job:{customer:job.customer,representative:job.representative,po:job.po,ext:job.ext},folder:d,checks},null,2)],
 ['README.txt','PREPRESS HANDOFF / REVIEW ONLY — NOT PRESS READY\nOriginals are byte-identical (SHA-256 checked). Use project.json mm placement and separate dielines to compose in validated prepress software. Preview SVG may use raster proxies and does not preserve CMYK/spot/ICC/fonts. Source-layout-REVIEW SVG embeds original supported image bytes at physical mm size without re-encoding; not a verified press-ready separation or PDF/X-4. Do not print preview as production artwork. Verify dieline, material, bleed, wrap, welding, and color before production.']);
 return {blob:zipFile(files),files,checks};
}
