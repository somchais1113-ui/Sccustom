/* Pin the actual gateway only for the approved preview or official production build. Never commit the live URL. */
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const qa=process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='feat/company-single-login-pilot';
const prod=process.env.VERCEL_ENV==='production'&&process.env.VERCEL_GIT_COMMIT_REF==='main';
if(qa||prod){
 const raw=(prod?process.env.BARCODEZY_PROD_GATEWAY_URL:process.env.BARCODEZY_QA_GATEWAY_URL)||'';
 if(raw&&!/^https:\/\/script\.google\.com\/a\/macros\/dhas\.com\/s\/[A-Za-z0-9_-]{20,}\/exec$/.test(raw))throw Error('Invalid domain-only gateway');
 const owner=String(process.env.BARCODEZY_PROD_OWNER_EMAIL||'').trim().toLowerCase();
 if(prod&&raw&&!/^[^\s@]+@dhas\.com$/.test(owner))throw Error('Missing production owner');
 const hash=prod&&raw?createHash('sha256').update(owner).digest('hex'):'';
 fs.writeFileSync("company-sso-config.js",'export const COMPANY_SSO_PILOT_URL='+JSON.stringify(raw)+';\nexport const COMPANY_SSO_OWNER_HASH='+JSON.stringify(hash)+';\n');
}
