import {folderGeometry,pocketPath,holePosition,folderChecks,SURFACES,folderComponents,componentFaceRect,pocketWelds,spineLabelTextLayout} from './folder-geometry.js?v=folder-accessible-size-v1';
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
 const hingeNotes=label?'':g.hinges.map((p,i)=>{const x=p.x+p.w/2,dir=i===0?-1:1,end=x+dir*pad*1.5,y=top-pad*.65;return line(p.x,0,p.x,y)+line(p.x+p.w,0,p.x+p.w,y)+line(x,y,end,y)+`<text x="${end+dir*2}" y="${y-2}" text-anchor="${i===0?'end':'start'}" fill="#a51228">แนวความกว้างร่องสัน ${p.w} mm.</text>`;}).join('');
 return {frame:{x:b.x-pad,y:b.y-4*pad,w:b.w+3*pad,h:b.h+5*pad},markup:`<g data-folder-dimensions pointer-events="none" fill="#526477" font-family="Arial,sans-serif" font-size="${font}">${h(0,width,top-pad*2,0,width+' mm')}${label?'':g.panels.map(p=>h(p.x,p.w,top,0,p.w+' mm')).join('')}${hingeNotes}${v(b.x+b.w+pad,0,height,width)}${h(b.x,b.w,b.y+b.h+pad,b.y+b.h,'Artwork '+Number(b.w.toFixed(3))+' mm')}</g>`};
}
export function folderSvg(d,face,assets={},mode='editor',showDimensions=false){
 const g=folderGeometry(d,face),label=face==='label',width=label?d.label.w:g.width,height=label?d.label.h:g.height,b=boundsFor(d,face),proof=mode==='proof'||mode==='surface',surfaceOnly=mode==='surface',editor=mode==='editor',cut=mode==='cut',print=mode==='print';
 const dimensions=editor&&d.guides&&showDimensions?technicalDimensions(g,label,width,height,b):null;
 const frame=dimensions?.frame||(proof?{x:0,y:0,w:width,h:height}:b), mat=d.surfaces[face==='inside'?'inside':'outside'];
 const model=folderComponents(d);
 const artwork=f=>d.art[f].filter(a=>!a.hidden).map(a=>assets[a.assetId]?`<image href="${e(assets[a.assetId])}" x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" preserveAspectRatio="none" opacity="${(a.opacity??100)/100}" transform="rotate(${a.rotation} ${a.x+a.w/2} ${a.y+a.h/2})" data-folder-object="${e(a.id)}"/>`:'').join('');
 const lt=spineLabelTextLayout(d.label,d.text.label);
 const labelArt=()=>artwork('label')+(d.text.label?`<text x="0" y="0" transform="translate(${lt.x} ${lt.y}) rotate(${lt.rotation})" fill="#111" font-family="sans-serif" font-size="${lt.fontSize}" dominant-baseline="central" text-anchor="middle">${e(d.text.label)}</text>`:'');
 const artNodes=label?labelArt():artwork(face);
 const holes=label?[]:model.holes.map(c=>({...c,...holePosition(g,c,face)}));
 const pockets=label?[]:model.pockets.filter(c=>c.face===face);
 const physicalHoles=holes.filter(h=>h.valid);
 const hardware=label?[]:model.edges.map(c=>componentFaceRect(g,c,face));
 const mech=face==='inside'&&model.mechanism?componentFaceRect(g,model.mechanism,face):null;
 const labelRect=!label&&face==='outside'&&model.label.enabled&&model.label.valid?componentFaceRect(g,model.label,face):null;
 const mask=`<mask id="folder-holes"><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="white"/>${physicalHoles.map(h=>`<circle cx="${h.x}" cy="${h.y}" r="${h.d/2}" fill="black"/>`).join('')}</mask>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${frame.w}mm" height="${frame.h}mm" viewBox="${frame.x} ${frame.y} ${frame.w} ${frame.h}" role="img" aria-label="${face} folder artwork">
 <defs>${mask}<clipPath id="folder-label-clip"><rect width="${d.label.w}" height="${d.label.h}"/></clipPath><pattern id="folder-grain" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 1L1 0L2 2L3 1" stroke="#fff" stroke-opacity=".13" stroke-width=".25" fill="none"/></pattern></defs>
 ${!cut?`<g ${!print?'mask="url(#folder-holes)"':''}>${!print?`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${label?d.label.color:mat.color}"/>${!label&&!surfaceOnly&&mat.material==='Duraplast'? `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="url(#folder-grain)"/>`:''}${!label&&face==='outside'?`<rect x="${g.panels[1].x}" width="${g.spine}" height="${height}" fill="${d.surfaces.spine.color}"/>`:''}`:''}
 ${artNodes}${!label&&d.text[face]?`<text x="${width*.76}" y="${height*.27}" fill="${label?'#111':'#c9ac6b'}" font-family="sans-serif" font-size="${label?3:8}" text-anchor="middle">${e(d.text[face])}</text>`:''}${labelRect&&!print?`<g data-folder-component="spine-label" pointer-events="none" transform="translate(${labelRect.x} ${labelRect.y})" clip-path="url(#folder-label-clip)"><rect width="${labelRect.w}" height="${labelRect.h}" fill="${d.label.color}"/>${labelArt()}</g>`:''}</g>`:''}
 ${!print&&!surfaceOnly?pockets.map(p=>`<g data-folder-component="pocket"><path d="${pocketPath(p)}" data-folder-object="${e(p.id)}" fill="${cut?'none':'#ffffff'}" fill-opacity=".18" stroke="${p.valid?(cut?'#0055bb':'#9fa9b8'):'#d02c37'}" stroke-width=".4"${!p.valid?' stroke-dasharray="2 1"':''}/>${!cut&&p.valid?pocketWelds(p).map(l=>`<path data-folder-weld="${l.side}" pointer-events="none" d="M${p.x+l.x1} ${p.y+l.y1}L${p.x+l.x2} ${p.y+l.y2}" stroke="#9fa9b8" stroke-width=".45" stroke-dasharray="1.5 1"/>`).join(''):''}</g>`).join(''):''}
 ${!print&&!surfaceOnly?holes.map(h=>`<g data-folder-component="hole"><circle data-folder-object="${e(h.id)}" cx="${h.x}" cy="${h.y}" r="${h.d/2}" fill="none" stroke="${cut||!h.valid?'#d02c37':'#adb3bc'}" stroke-width=".3"${!h.valid?' stroke-dasharray="2 1"':''}/>${!cut&&h.valid&&h.eyelet!=='plain'&&h.rim>0?`<circle data-folder-component="eyelet" pointer-events="none" cx="${h.x}" cy="${h.y}" r="${h.d/2+h.rim/2}" fill="none" stroke="${h.eyelet==='gold'?'#c3a363':h.eyelet==='black'?'#171717':'#adb3bc'}" stroke-width="${h.rim}"/>`:''}</g>`).join(''):''}
 ${!print&&!cut&&!surfaceOnly?hardware.map(r=>`<rect data-folder-component="metal-edge" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="#c5c9ce" stroke="#9299a2" stroke-width=".22"/>`).join(''):''}
 ${mech&&!print&&!cut&&!surfaceOnly?`<g data-folder-component="mechanism"><rect x="${mech.x}" y="${mech.y}" width="${mech.w}" height="${mech.h}" rx="1.5" fill="#a6a9ad"/>${mech.rings.map(y=>`<ellipse cx="${mech.x+mech.w/2}" cy="${y}" rx="${Math.min(mech.radius,mech.w/2)}" ry="${mech.tube}" fill="none" stroke="#dfe3e8" stroke-width="${mech.tube}"/>`).join('')}${mech.lever?`<rect x="${mech.x+mech.w*.2}" y="${mech.y+mech.h*.45}" width="${mech.w*.6}" height="${mech.tube*3}" rx="1" fill="#e5e7eb"/>`:''}</g>`:''}
 ${(editor&&d.guides)||cut?`<g fill="none" stroke-width=".35"><rect x="0" y="0" width="${width}" height="${height}" stroke="#253b52"/><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" stroke="#dc394c" stroke-dasharray="2 1"/>${!label?`<rect x="${-g.wrap}" y="${-g.wrap}" width="${width+2*g.wrap}" height="${height+2*g.wrap}" stroke="#dca231"/>${g.panels.slice(0,2).map(p=>`<path d="M${p.x+p.w} 0V${height} M${p.x+p.w+g.hinge} 0V${height}" stroke="#b8b8b8" stroke-dasharray="2 1"/>`).join('')}`:''}<rect x="3" y="3" width="${Math.max(0,width-6)}" height="${Math.max(0,height-6)}" stroke="#41ab7b" stroke-dasharray="2 1"/></g>`:''}
 ${cut&&model.issues.some(i=>i.level==='block')?`<text x="0" y="8" font-size="4" fill="#d02c37">REVIEW ONLY - INVALID COMPONENT GEOMETRY</text>`:''}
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
