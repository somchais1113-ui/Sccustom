/**
 * SCCUSTOM Central Hub — Phase 3.2 (authenticated API + opt-in Admin member management).
 * Apps Script standalone project. Execute as deployment owner.
 * Never trust browser-provided emails, roles, file IDs or Google token claims.
 *
 * Script Properties (configured by administrator, never committed):
 * GOOGLE_WEB_CLIENT_ID, HUB_OWNER_EMAIL, ALLOWED_PARENT_ORIGIN, SPREADSHEET_ID, PROJECTS_FOLDER_ID
 *
 * Project writes remain disabled. Member writes require HUB_MEMBER_WRITES_ENABLED=true.
 */
var HUB_SCHEMA = ['JOBS','REVISIONS','ACTIVITY_LOG','EXPORT_LOG','USERS','SETTINGS'];
var HUB_ROLES = ['Admin','Manager','Designer','Sales'];
var HUB_ACTIONS = ['auth.me','system.health','jobs.list','jobs.get','revisions.list','members.list','members.save','analytics.record','analytics.check','analytics.summary','analytics.demo','analytics.bu.save'];
var HUB_MAX_ROWS = 10000;
var HUB_USER_HEADERS_V1 = ['email','display_name','role','status','created_at','updated_at'];
var HUB_USER_HEADERS_V2 = HUB_USER_HEADERS_V1.concat(['employee_id','department','my_jobs','inventory','reports','updated_by']);
var HUB_PERMISSION_FIELDS = {myJobs:'my_jobs',inventory:'inventory',reports:'reports'};
var HUB_AUDIT_HEADERS = ['event_id','timestamp','actor_email','job_id','action','revision','request_id','result','detail'];

function doGet() {
  var props = PropertiesService.getScriptProperties();
  var origin = String(props.getProperty('ALLOWED_PARENT_ORIGIN') || '');
  if (!/^https:\/\/[a-z0-9.-]+$/.test(origin) || origin.indexOf('..') !== -1) {
    return HtmlService.createHtmlOutput('Central Hub not configured');
  }
  var page = HtmlService.createTemplateFromFile('Bridge');
  page.parentOriginJson = JSON.stringify(origin);
  return page.evaluate()
    .setTitle('SCCUSTOM Central Hub Bridge')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function hubError_(code, message) {
  var error = new Error(message || code);
  error.hubCode = code;
  return error;
}

function hubConfig_() {
  var p = PropertiesService.getScriptProperties();
  var config = {
    clientId: String(p.getProperty('GOOGLE_WEB_CLIENT_ID') || '').trim(),
    ownerEmail: String(p.getProperty('HUB_OWNER_EMAIL') || '').trim().toLowerCase(),
    spreadsheetId: String(p.getProperty('SPREADSHEET_ID') || '').trim(),
    projectsFolderId: String(p.getProperty('PROJECTS_FOLDER_ID') || '').trim()
  };
  if (!/^[0-9]+-[a-z0-9-]+\.apps\.googleusercontent\.com$/.test(config.clientId) ||
      !/^[a-z0-9][a-z0-9.+_-]*@gmail\.com$/.test(config.ownerEmail) ||
      !/^[A-Za-z0-9_-]{15,}$/.test(config.spreadsheetId) ||
      !/^[A-Za-z0-9_-]{15,}$/.test(config.projectsFolderId)) {
    throw hubError_('NOT_CONFIGURED', 'Backend configuration is incomplete');
  }
  return config;
}

function verifyIdentity_(idToken, config) {
  if (typeof idToken !== 'string' || idToken.length < 100 || idToken.length > 4096 ||
      !/^[A-Za-z0-9._-]+$/.test(idToken)) {
    throw hubError_('UNAUTHENTICATED', 'Google sign-in required');
  }
  // Google tokeninfo verifies the signature/expiry for the pilot. For
  // production scale, replace with a vetted Google JWT verifier and JWKS.
  var result;
  try {
    result = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' +
      encodeURIComponent(idToken), {muteHttpExceptions:true, followRedirects:false});
  } catch (err) {
    throw hubError_('AUTH_UNAVAILABLE', 'Identity verification unavailable');
  }
  if (result.getResponseCode() !== 200) {
    throw hubError_('UNAUTHENTICATED', 'Invalid or expired Google credential');
  }
  var claims;
  try { claims = JSON.parse(result.getContentText()); }
  catch (err) { throw hubError_('UNAUTHENTICATED', 'Invalid Google identity response'); }
  if (!claims || typeof claims !== 'object' || Array.isArray(claims)) {
    throw hubError_('UNAUTHENTICATED', 'Invalid Google identity response');
  }
  var email = typeof claims.email === 'string' ? claims.email.toLowerCase().trim() : '';
  var owner = email === config.ownerEmail && (claims.hd == null || claims.hd === '');
  var company = claims.hd === 'dhas.com' && /^[^@\s]+@dhas\.com$/.test(email);
  var expiry = typeof claims.exp === 'number' || typeof claims.exp === 'string' ? Number(claims.exp) : NaN;
  var verified = claims.email_verified === true || claims.email_verified === 'true';
  if (claims.aud !== config.clientId ||
      !['accounts.google.com','https://accounts.google.com'].includes(claims.iss) ||
      !Number.isSafeInteger(expiry) || expiry <= Math.floor(Date.now()/1000) ||
      typeof claims.sub !== 'string' || !claims.sub.trim() || claims.sub.length > 255 ||
      !verified || (!owner && !company)) {
    throw hubError_('UNAUTHENTICATED', 'Google identity not authorized for this organization');
  }
  return {email:email, sub:claims.sub, owner:owner};
}

function hubTable_(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) throw hubError_('BAD_SCHEMA', 'Missing database tab: ' + name);
  var columns = sheet.getLastColumn();
  if (!columns || sheet.getLastRow() < 1) throw hubError_('BAD_SCHEMA', 'Empty database headers: ' + name);
  if (sheet.getLastRow() > HUB_MAX_ROWS) throw hubError_('LIMIT', 'Table too large for this API version');
  var data = sheet.getRange(1,1,Math.max(sheet.getLastRow(),1),columns).getDisplayValues();
  var headers = data.shift().map(function(x){return String(x).trim();});
  if (headers.some(function(x){return !x;})) throw hubError_('BAD_SCHEMA', 'Blank header in ' + name);
  return data.filter(function(row){return row.some(function(v){return String(v).trim();});})
    .map(function(row) {
      var out = {};
      headers.forEach(function(key,i){out[key]=row[i] == null ? '' : String(row[i]);});
      return out;
    });
}

// A strict header contract keeps both the old six-field client and the new
// twelve-field registry compatible without silently interpreting shifted columns.
function hubUsers_(ss) {
  var sheet=ss.getSheetByName('USERS');
  var columns=sheet ? sheet.getLastColumn() : 0;
  var expected=columns===HUB_USER_HEADERS_V1.length ? HUB_USER_HEADERS_V1 : HUB_USER_HEADERS_V2;
  if(!sheet || columns!==expected.length || sheet.getLastRow()<1 || sheet.getLastRow()>HUB_MAX_ROWS)
    throw hubError_('BAD_SCHEMA','Invalid USERS schema');
  var grid=sheet.getRange(1,1,sheet.getLastRow(),columns).getDisplayValues();
  if(expected.some(function(key,index){return grid[0][index]!==key;}))
    throw hubError_('BAD_SCHEMA','Invalid USERS column order');
  return {sheet:sheet,version:columns===12?2:1,columns:columns,rows:grid.slice(1).map(function(row,index){
    var value={rowNumber:index+2};
    expected.forEach(function(key,col){value[key]=String(row[col]==null?'':row[col]);});
    return value;
  })};
}

function hubPermission_(value) {
  if(value==null || String(value).trim()==='') return 'Default';
  var normalized=String(value).trim();
  // An unexpected spreadsheet value never creates a permission grant.
  return ['Default','Allow','Deny'].includes(normalized) ? normalized : 'Deny';
}

function hubPermissions_(user) {
  var result={};
  Object.keys(HUB_PERMISSION_FIELDS).forEach(function(key){
    result[key]=hubPermission_(user[HUB_PERMISSION_FIELDS[key]]);
  });
  return result;
}

function hubEffectivePermissions_(permissions, owner, role) {
  // Reports and inventory are administrative areas, never grantable by a
  // per-user Allow override. Preserve registered users' My Jobs policy.
  var admin=!!owner || role==='Admin';
  return {myJobs:admin || permissions.myJobs!=='Deny',inventory:admin,reports:admin};
}

function hubActor_(ss, identity) {
  var registry=hubUsers_(ss);
  var matched=registry.rows.filter(function(u){
    return String(u.email||'').trim().toLowerCase()===identity.email;
  });
  var user=matched[0];
  var role=String(user && user.role || '').trim();
  if(matched.length!==1 || String(user.status||'').trim().toLowerCase()!=='active' ||
      HUB_ROLES.indexOf(role)===-1 || (identity.owner && role!=='Admin')) {
    throw hubError_('FORBIDDEN','Account is not an active approved Hub user');
  }
  var permissions=hubPermissions_(user);
  return {email:identity.email,role:role,owner:identity.owner,displayName:user.display_name||'',
    employeeId:user.employee_id||'',department:user.department||'',permissions:permissions,
    effectivePermissions:hubEffectivePermissions_(permissions,identity.owner,role)};
}

function hubRequireTool_(actor, key) {
  if(!actor.effectivePermissions || actor.effectivePermissions[key]!==true)
    throw hubError_('FORBIDDEN','Member does not have permission for this tool');
}

function hubSafeText_(v, max) {
  if (v == null) return '';
  if (typeof v !== 'string' || v.length > max || /[\u0000-\u001f]/.test(v)) {
    throw hubError_('BAD_REQUEST','Invalid filter text');
  }
  return v.trim();
}

function hubListJobs_(ss, payload) {
  var query = hubSafeText_(payload.query,80).toLowerCase();
  var status = hubSafeText_(payload.status,40).toLowerCase();
  var limit = payload.limit == null ? 25 : Number(payload.limit);
  var offset = payload.offset == null ? 0 : Number(payload.offset);
  if (!Number.isInteger(limit) || limit < 1 || limit > 50 ||
      !Number.isInteger(offset) || offset < 0 || offset > 10000) {
    throw hubError_('BAD_REQUEST','Invalid pagination');
  }
  var jobs = hubTable_(ss,'JOBS')
    .filter(function(j) { return j.job_id && (!status || String(j.status || '').toLowerCase() === status); })
    .filter(function(j) {
      return !query || [j.job_id,j.customer_name,j.product_id,j.brand_id,j.owner_email]
        .some(function(v){return String(v || '').toLowerCase().indexOf(query) >= 0;});
    });
  jobs.sort(function(a,b){return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));});
  return {total:jobs.length,offset:offset,limit:limit,jobs:jobs.slice(offset,offset+limit).map(function(j){
    return {job_id:j.job_id,customer_name:j.customer_name,product_id:j.product_id,
      brand_id:j.brand_id,status:j.status,owner_email:j.owner_email,updated_at:j.updated_at,
      current_revision:j.current_revision,product_asset_version:j.product_asset_version};
  })};
}

function hubRevisionList_(ss, payload) {
  var jobId = hubSafeText_(payload.jobId,48);
  if (!/^ART-20\d{2}-\d{6}$/.test(jobId)) throw hubError_('BAD_REQUEST','Invalid job ID');
  var rows = hubTable_(ss,'REVISIONS').filter(function(r){return r.job_id === jobId;});
  rows.sort(function(a,b){return Number(b.revision_number || 0)-Number(a.revision_number || 0);});
  return {jobId:jobId,revisions:rows.slice(0,50).map(function(r){
    return {revision_id:r.revision_id,revision_number:r.revision_number,
      created_at:r.created_at,created_by:r.created_by,checksum:r.checksum};
  })};
}

function hubFileUnderProjects_(file, folderId) {
  var queue = [], cursor = file.getParents(), visited = {}, depth = 0;
  while(cursor.hasNext()) queue.push(cursor.next());
  while(queue.length && depth++ < 150) {
    var folder=queue.shift(),id=folder.getId();
    if (id === folderId) return true;
    if (visited[id]) continue;
    visited[id]=true;
    var parents=folder.getParents();
    while(parents.hasNext()) queue.push(parents.next());
  }
  return false;
}

function hubLoadJob_(ss, config, payload) {
  var jobId = hubSafeText_(payload.jobId,48);
  if (!/^ART-20\d{2}-\d{6}$/.test(jobId)) throw hubError_('BAD_REQUEST','Invalid job ID');
  var matches=hubTable_(ss,'JOBS').filter(function(row){return row.job_id===jobId;});
  if (matches.length!==1) throw hubError_('NOT_FOUND','Job not found or index is ambiguous');
  var id=String(matches[0].project_file_id || '');
  if (!/^[A-Za-z0-9_-]{15,}$/.test(id)) throw hubError_('NOT_READY','Project JSON not stored yet');
  var file;
  try{ file=DriveApp.getFileById(id); }
  catch(err){throw hubError_('NOT_FOUND','Project file unavailable');}
  if (!hubFileUnderProjects_(file,config.projectsFolderId)) {
    throw hubError_('FORBIDDEN','Project file is outside approved Drive root');
  }
  if(file.getSize() > 3*1024*1024) throw hubError_('LIMIT','Project is too large');
  var content, parsed;
  try{
    content=file.getBlob().getDataAsString('UTF-8');
    parsed=JSON.parse(content);
  }catch(err){throw hubError_('BAD_DATA','Project file is not valid JSON');}
  if(parsed.app !== 'SCCUSTOM' || !parsed.project || parsed.project.id !== jobId) {
    throw hubError_('BAD_DATA','Project file does not match job index');
  }
  return {jobId:jobId,revision:matches[0].current_revision,project:parsed.project};
}

function hubHealth_(ss, config, actor) {
  var missing=HUB_SCHEMA.filter(function(n){return !ss.getSheetByName(n);});
  if(missing.length) throw hubError_('BAD_SCHEMA','Missing database tabs: '+missing.join(', '));
  var folder;
  try{folder=DriveApp.getFolderById(config.projectsFolderId);}
  catch(err){throw hubError_('DRIVE_UNAVAILABLE','Projects folder inaccessible');}
  if (!folder) throw hubError_('DRIVE_UNAVAILABLE','Projects folder inaccessible');
  return {database:'ok',projectsFolder:'ok',schemaVersion:String(hubUsers_(ss).version),actorRole:actor.role,writeEnabled:false};
}


/** Registered Admins manage members; only Owner may appoint or modify Admins. */
function hubRequireAdmin_(actor, config) {
  if (actor.role !== 'Admin') {
    throw hubError_('FORBIDDEN','Admin access required');
  }
}
function hubMemberWritesEnabled_() {
  return PropertiesService.getScriptProperties().getProperty('HUB_MEMBER_WRITES_ENABLED') === 'true';
}
function hubMemberPublic_(user, actor, config) {
  var owner=String(user.email).trim().toLowerCase()===config.ownerEmail;
  var permissions=hubPermissions_(user);
  var invalidPermissions=Object.keys(HUB_PERMISSION_FIELDS).filter(function(key){
    var v=String(user[HUB_PERMISSION_FIELDS[key]]||'').trim();
    return v!=='' && !['Default','Allow','Deny'].includes(v);
  });
  return {email:user.email,displayName:user.display_name,role:user.role,status:user.status,
    employeeId:user.employee_id||'',department:user.department||'',
    myJobs:permissions.myJobs,inventory:permissions.inventory,reports:permissions.reports,
    permissions:permissions,invalidPermissions:invalidPermissions,
    effectivePermissions:hubEffectivePermissions_(permissions,owner,String(user.role).trim()),
    createdAt:user.created_at||'',updatedAt:user.updated_at||'',updatedBy:user.updated_by||'',
    owner:owner,protected:owner || (!actor.owner && String(user.role).trim()==='Admin')};
}

function hubMemberList_(ss, actor, config) {
  hubRequireAdmin_(actor,config);
  var registry=hubUsers_(ss);
  return {schemaVersion:String(registry.version),writeEnabled:hubMemberWritesEnabled_(),
    members:registry.rows.filter(function(u){return !!String(u.email).trim();}).map(function(u){
      return hubMemberPublic_(u,actor,config);
    })};
}

// Empty patch values preserve the existing member. On a new record a blank
// Employee ID/department remains allowed for the legacy six-field Admin form.
// To reset an individual permission explicitly send "Default".
function hubMemberField_(payload,key,previous,max) {
  if(payload[key]==null || payload[key]==='') return previous==null?'':String(previous);
  var value=hubSafeText_(payload[key],max);
  return value==='' ? (previous==null?'':String(previous)) : value;
}

function hubMemberText_(text,message) {
  if(/^[=+@'-]/.test(text)) throw hubError_('BAD_REQUEST',message);
  return text;
}

function hubMemberPermissionPatch_(payload, key, previous) {
  var raw=payload[key];
  if(raw==null || raw==='') {
    var existing=String(previous||'').trim();
    // Existing invalid values do not silently become Default.
    if(existing && !['Default','Allow','Deny'].includes(existing))
      throw hubError_('BAD_SCHEMA','Correct invalid permission: '+key);
    return existing||'Default';
  }
  var value=hubSafeText_(raw,20);
  if(value==='') return hubMemberPermissionPatch_({},key,previous);
  if(!['Default','Allow','Deny'].includes(value)) throw hubError_('BAD_REQUEST','Invalid permission: '+key);
  return value;
}

function hubAuditSheet_(ss) {
  var sheet=ss.getSheetByName('ACTIVITY_LOG');
  if(!sheet || sheet.getLastColumn()!==HUB_AUDIT_HEADERS.length || sheet.getLastRow()<1)
    throw hubError_('BAD_SCHEMA','Invalid ACTIVITY_LOG schema');
  var head=sheet.getRange(1,1,1,HUB_AUDIT_HEADERS.length).getDisplayValues()[0];
  if(HUB_AUDIT_HEADERS.some(function(key,i){return head[i]!==key;}))
    throw hubError_('BAD_SCHEMA','Invalid ACTIVITY_LOG column order');
  return sheet;
}

function hubMemberSave_(ss, actor, config, payload) {
  hubRequireAdmin_(actor,config);
  if(!hubMemberWritesEnabled_()) throw hubError_('WRITES_DISABLED','Member management is read-only until enabled by the deployment owner');
  var email=hubSafeText_(payload.email,254).toLowerCase();
  var mode=hubSafeText_(payload.mode,10);
  if(!/^[a-z0-9][a-z0-9._+-]*@dhas\.com$/.test(email) || email===config.ownerEmail ||
      !['add','update'].includes(mode)) throw hubError_('BAD_REQUEST','Invalid member details or role');

  var lock=LockService.getScriptLock();
  if(!lock.tryLock(10000)) throw hubError_('BUSY','Please retry member management');
  try {
    // Re-read actor and member state inside the lock. Browser-provided role,
    // timestamps, updatedBy, owner flags, etc. are never trusted.
    var current=hubActor_(ss,{email:actor.email,owner:actor.email===config.ownerEmail});
    hubRequireAdmin_(current,config);
    var registry=hubUsers_(ss);
    var sheet=registry.sheet;
    var matches=registry.rows.filter(function(u){return String(u.email).trim().toLowerCase()===email;});
    if(matches.length>1) throw hubError_('BAD_SCHEMA','Duplicate member email');
    if(mode==='add' && matches.length) throw hubError_('CONFLICT','Member already exists');
    if(mode==='update' && matches.length!==1) throw hubError_('NOT_FOUND','Member not found');
    var prior=matches[0]||{};
    var name=hubMemberText_(hubMemberField_(payload,'displayName',prior.display_name,100),'Invalid member name');
    var role=hubMemberField_(payload,'role',prior.role,20);
    var status=hubMemberField_(payload,'status',prior.status,20);
    if(!name || !HUB_ROLES.includes(role) || !['active','disabled'].includes(status))
      throw hubError_('BAD_REQUEST','Invalid member details or role');
    if(!current.owner && (role==='Admin' || String(prior.role||'').trim()==='Admin'))
      throw hubError_('FORBIDDEN','Only Owner may assign or edit Admin roles');
    var newFields=['employeeId','department','myJobs','inventory','reports'];
    if(registry.version===1 && newFields.some(function(k){return payload[k]!=null && String(payload[k]).trim()!=='';}))
      throw hubError_('BAD_SCHEMA','USERS must be migrated to 12 fields before saving employee permissions');

    var id='',department='',perm={myJobs:'Default',inventory:'Default',reports:'Default'},audit=null;
    var eventId=null;
    if(registry.version===2){
      id=hubMemberField_(payload,'employeeId',prior.employee_id,64);
      department=hubMemberText_(hubMemberField_(payload,'department',prior.department,100),'Invalid department');
      if(id && !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id)) throw hubError_('BAD_REQUEST','Invalid employee ID');
      if(prior.employee_id && String(prior.employee_id).trim()!==id)
        throw hubError_('CONFLICT','Existing employee ID cannot be changed by member update');
      if(id && registry.rows.some(function(u){
        return u.rowNumber!==prior.rowNumber && String(u.employee_id||'').trim().toLowerCase()===id.toLowerCase();
      })) throw hubError_('CONFLICT','Employee ID already assigned');
      Object.keys(HUB_PERMISSION_FIELDS).forEach(function(key){
        perm[key]=hubMemberPermissionPatch_(payload,key,prior[HUB_PERMISSION_FIELDS[key]]);
      });
      audit=hubAuditSheet_(ss);
      eventId=Utilities.getUuid();
    }
    if(mode==='add' && sheet.getLastRow()>=HUB_MAX_ROWS) throw hubError_('LIMIT','Member table is full');

    var now=new Date().toISOString();
    var row=mode==='add' ? sheet.getLastRow()+1 : prior.rowNumber;
    var created=now;
    if(mode==='update'){
      var originalCreated=sheet.getRange(row,5,1,1);
      if(originalCreated.getFormula()) throw hubError_('BAD_SCHEMA','Unexpected formula in creation timestamp');
      created=originalCreated.getValue();
    }
    var values=[email,name,role,status,created,now];
    if(registry.version===2) values=values.concat([id,department,perm.myJobs,perm.inventory,perm.reports,current.email]);
    if(mode==='add' && row>sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(),1);
    if(registry.version===2) sheet.getRange(row,7,1,1).setNumberFormat('@');
    // Single setValues call for the member row. The original email is never
    // overwritten on update; the original creation timestamp retains its type.
    if(mode==='add') sheet.getRange(row,1,1,values.length).setValues([values]);
    else sheet.getRange(row,2,1,values.length-1).setValues([values.slice(1)]);
    SpreadsheetApp.flush();

    var auditLogged=null;
    if(audit){
      try{
        // Only target email and changed field names; do not copy employee IDs,
        // departments, tokens, or the full member record into the log.
        var changed=['display_name','role','status','employee_id','department','my_jobs','inventory','reports'].filter(function(key){
          var index=HUB_USER_HEADERS_V2.indexOf(key);
          return mode==='add' || String(prior[key]||'')!==String(values[index]||'');
        });
        audit.appendRow([eventId,now,current.email,'','member.'+mode,'',eventId,'success',JSON.stringify({targetEmail:email,changedFields:changed})]);
        SpreadsheetApp.flush();
        auditLogged=true;
      }catch(error){
        // The member save already succeeded, with authoritative updated_at and
        // updated_by. Report this separate failure; never encourage duplicate add retries.
        auditLogged=false;
      }
    }
    var saved={};
    (registry.version===2 ? HUB_USER_HEADERS_V2 : HUB_USER_HEADERS_V1).forEach(function(key,index){saved[key]=String(values[index]==null?'':values[index]);});
    var result=hubMemberPublic_(saved,current,config);
    result.schemaVersion=String(registry.version);
    result.auditLogged=auditLogged;
    if(auditLogged===false) result.warning='Member saved, but activity history could not be recorded';
    return result;
  }finally{lock.releaseLock();}
}

// Operational analytics only: no artwork/customer contents, session credentials or
// employee-supplied identifiers. Feature remains off until live QA and rollout.
var HUB_ANALYTICS_ACTIONS=['workspace.open','job.saved','job.approved','job.reopened','artwork.export','work.interval'];
// Fail closed on partially configured rollout; pilot allowlist is an operator-only script property.
function analyticsRollout_(){
  var p=PropertiesService.getScriptProperties(),mode=String(p.getProperty('HUB_ANALYTICS_MODE')||'').trim();
  var raw=String(p.getProperty('HUB_ANALYTICS_START_AT')||'').trim(),start=Date.parse(raw);
  var accounts=String(p.getProperty('HUB_ANALYTICS_PILOT_EMAILS')||'').toLowerCase().split(',').map(function(x){return x.trim();}).filter(Boolean);
  var configured=['pilot','company'].indexOf(mode)!==-1&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(raw)&&Number.isFinite(start)&&(mode!=='pilot'||accounts.length>0);
  return {enabled:p.getProperty('HUB_ANALYTICS_ENABLED')==='true'&&configured&&start<=Date.now(),mode:configured?mode:'off',start:configured?start:null,accounts:accounts};
}
function analyticsEnabled_(){return analyticsRollout_().enabled;}
function analyticsPermitted_(identity,rollout){
  return rollout.mode==='pilot'?rollout.accounts.indexOf(identity.email)!==-1:
    rollout.mode==='company'&&(identity.owner===true||/@dhas\.com$/.test(identity.email));
}
function analyticsCheck_(ss,identity){
  analyticsActor_(ss,identity); // verified active identity; no report read or write
  var rollout=analyticsRollout_(),allowed=analyticsPermitted_(identity,rollout);
  return {verified:true,enabled:rollout.enabled&&allowed,mode:rollout.mode,startAt:rollout.start==null?null:new Date(rollout.start).toISOString()};
}
function analyticsProfileIdentity_(token,config){
  // The current Google profile uses an OAuth access token (openid/email/profile).
  // This credential can write operational events only; it can NEVER authorize Admin reads.
  var client=String(PropertiesService.getScriptProperties().getProperty('PROFILE_GOOGLE_WEB_CLIENT_ID')||'').trim();
  if(!/^[0-9]+-[a-z0-9-]+\.apps\.googleusercontent\.com$/.test(client)||!/^[-A-Za-z0-9._~+/=]{20,4096}$/.test(token||''))
    throw hubError_('UNAUTHENTICATED','Analytics identity unavailable');
  var info,user;
  try{
    // POST body rather than token in URL. Fail closed if the provider does not support it.
    var t=UrlFetchApp.fetch('https://www.googleapis.com/oauth2/v2/tokeninfo',{method:'post',payload:{access_token:token},muteHttpExceptions:true,followRedirects:false});
    if(t.getResponseCode()!==200)throw Error('token');
    info=JSON.parse(t.getContentText());
    if(info.audience!==client || info.issued_to!==client || !(Number(info.expires_in)>0))throw Error('audience');
    var u=UrlFetchApp.fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+token},muteHttpExceptions:true,followRedirects:false});
    if(u.getResponseCode()!==200)throw Error('user');
    user=JSON.parse(u.getContentText());
  }catch(err){throw hubError_('UNAUTHENTICATED','Analytics identity verification failed');}
  var email=String(user.email||'').trim().toLowerCase();
  if(user.email_verified!==true||String(info.user_id||'')!==String(user.sub||'')||!user.sub||String(info.email||'').toLowerCase()!==email ||
     (user.hd!=='dhas.com'||!/^[a-z0-9][a-z0-9.+_-]*@dhas\.com$/.test(email)) && email!==config.ownerEmail)
    throw hubError_('FORBIDDEN','Analytics is limited to verified company accounts and Owner');
  return {email:email,owner:email===config.ownerEmail,sub:String(user.sub)};
}
function analyticsBuMap_(ss){
  var found=hubTable_(ss,'SETTINGS').filter(function(r){return r.key==='analytics_bu_by_email';});
  var result=Object.create(null);
  if(found.length>1)throw hubError_('BAD_SCHEMA','Duplicate BU configuration');
  if(found.length===1){
    try{var data=JSON.parse(found[0].value);Object.keys(data||{}).forEach(function(email){if(typeof data[email]==='string'&&data[email].length<=100)result[email]=data[email];});}
    catch(e){throw hubError_('BAD_SCHEMA','Invalid BU configuration');}
  }
  return result;
}
function analyticsSaveBu_(ss,actor,config,payload){
  hubRequireAdmin_(actor,config);
  if(!analyticsEnabled_())throw hubError_('WRITES_DISABLED','Operational analytics is not enabled');
  var email=String(payload.email||'').trim().toLowerCase(),bu=String(payload.bu||'').trim();
  if(!email||email.length>254||bu.length>100||/[\u0000-\u001f]/.test(bu)||/^[=+@-]/.test(bu))throw hubError_('BAD_REQUEST','Invalid BU value');
  var lock=LockService.getScriptLock();if(!lock.tryLock(5000))throw hubError_('BUSY','Retry BU update');
  try{
    var current=hubActor_(ss,{email:actor.email,owner:actor.owner});hubRequireAdmin_(current,config);
    var users=hubUsers_(ss).rows.filter(function(u){return String(u.email).trim().toLowerCase()===email&&String(u.status).trim().toLowerCase()==='active';});
    if(users.length!==1)throw hubError_('NOT_FOUND','Active member not found');
    var sheet=ss.getSheetByName('SETTINGS'),grid=sheet.getRange(1,1,sheet.getLastRow(),3).getDisplayValues();
    if(sheet.getLastColumn()!==3 || grid[0].join('|')!=='key|value|description')throw hubError_('BAD_SCHEMA','Invalid SETTINGS header');
    var index=grid.findIndex(function(r){return r[0]==='analytics_bu_by_email';});
    var mapping=analyticsBuMap_(ss);if(bu)mapping[email]=bu;else delete mapping[email];
    var encoded=JSON.stringify(mapping);if(encoded.length>45000)throw hubError_('LIMIT','BU configuration too large');
    var row=index>=1?index+1:sheet.getLastRow()+1;
    if(row>sheet.getMaxRows())sheet.insertRowsAfter(sheet.getMaxRows(),1);
    sheet.getRange(row,1,1,3).setValues([['analytics_bu_by_email',encoded,'Explicit report BU mapping; no role grants']]);SpreadsheetApp.flush();
    var auditLogged=true;
    try{var id=Utilities.getUuid();hubAuditSheet_(ss).appendRow([id,new Date().toISOString(),current.email,'','analytics.bu.set','',id,'success',JSON.stringify({targetEmail:email,bu:bu})]);SpreadsheetApp.flush();}catch(e){auditLogged=false;}
    return {email:email,bu:bu||'Unassigned',auditLogged:auditLogged};
  }finally{lock.releaseLock();}
}
function analyticsActor_(ss,identity){
  var rows=hubUsers_(ss).rows.filter(function(r){return String(r.email).trim().toLowerCase()===identity.email;});
  if(rows.length>1||rows.length===1 && String(rows[0].status).trim().toLowerCase()!=='active')
    throw hubError_('FORBIDDEN','Account not eligible for operational analytics');
  var u=rows[0]||{},dept=String(u.department||'').trim().slice(0,100);
  // BU is distinct from department; explicit owner-maintained mapping in SETTINGS.
  var settings=hubTable_(ss,'SETTINGS').filter(function(r){return r.key==='analytics_bu_by_department';});
  var mapping={}; if(settings.length===1){try{mapping=JSON.parse(settings[0].value)||{};}catch(e){}}
  var byUser=analyticsBuMap_(ss);
  var bu=Object.prototype.hasOwnProperty.call(byUser,identity.email)?byUser[identity.email]:Object.prototype.hasOwnProperty.call(mapping,dept)&&typeof mapping[dept]==='string'?mapping[dept].trim().slice(0,100):'Unassigned';
  return {email:identity.email,department:dept||'Unassigned',bu:bu||'Unassigned',displayName:String(u.display_name||'').slice(0,100)};
}
function analyticsString_(v,max,regex){
  if(v==null||v==='')return '';
  if(typeof v!=='string'||v.length>max||!regex.test(v))throw hubError_('BAD_REQUEST','Invalid analytics metadata');
  return v;
}
function analyticsNormalize_(e,now){
  if(!e||typeof e!=='object'||Array.isArray(e)||HUB_ANALYTICS_ACTIONS.indexOf(e.action)===-1)
    throw hubError_('BAD_REQUEST','Invalid analytics event');
  var id=analyticsString_(e.id,64,/^[a-f0-9-]{36}$/i),time=Date.parse(e.at);
  if(!id||!Number.isFinite(time)||time>now+120000||time<now-86400000)throw hubError_('BAD_REQUEST','Invalid analytics event time or ID');
  var d={schema:'sccustom.analytics.v1',observedAt:new Date(time).toISOString()};
  if(e.action!=='workspace.open'){
    d.jobKey=analyticsString_(e.jobKey,36,/^[a-f0-9-]{36}$/i);
    if(!d.jobKey||!/^ART-20\d{2}-\d{6}$/.test(e.jobId||'')||!Number.isSafeInteger(e.revision)||e.revision<1||e.revision>100000)throw hubError_('BAD_REQUEST','Invalid job reference');
    d.brand=analyticsString_(e.brand,80,/^[A-Za-z0-9._ -]+$/);
    d.product=analyticsString_(e.product,100,/^[A-Za-z0-9._ -]+$/);
    d.method=analyticsString_(e.method,30,/^(Silkscreen|Engraving|Folder|Sleeve)$/);
    if(e.quantity!=null&&(!Number.isSafeInteger(e.quantity)||e.quantity<0||e.quantity>100000000))throw hubError_('BAD_REQUEST','Invalid quantity');
    d.quantity=e.quantity==null?null:e.quantity;
    d.artworkReady=e.artworkReady===true;
    if(e.action==='artwork.export'){
      d.format=analyticsString_(e.format,50,/^[A-Za-z0-9._:-]+$/);
      d.exportId=analyticsString_(e.exportId,90,/^SCX-[0-9]{14}-[A-Za-z0-9]+$/);
      if(!d.format||!d.exportId)throw hubError_('BAD_REQUEST','Invalid export metadata');
    }
    if(e.action==='work.interval'){
      if(!Number.isInteger(e.activeSeconds)||e.activeSeconds<1||e.activeSeconds>900)throw hubError_('BAD_REQUEST','Invalid active interval');
      d.activeSeconds=e.activeSeconds;d.bucket=Math.floor(time/900000);
    }
  }
  return {id:id,action:e.action,jobId:e.action==='workspace.open'?'':e.jobId,revision:e.action==='workspace.open'?'':e.revision,detail:d};
}
function analyticsRows_(ss){
  var rows=hubTable_(ss,'ACTIVITY_LOG');
  return rows.filter(function(r){return HUB_ANALYTICS_ACTIONS.indexOf(r.action)!==-1&&r.result==='success';}).map(function(r){
    try{var d=JSON.parse(r.detail);return d.schema==='sccustom.analytics.v1'&&Number.isFinite(Date.parse(r.timestamp))?{id:r.event_id,at:r.timestamp,email:r.actor_email,jobId:r.job_id,action:r.action,revision:Number(r.revision),detail:d}:null;}catch(e){return null;}
  }).filter(Boolean);
}
function analyticsRecord_(ss,identity,payload){
  var rollout=analyticsRollout_();
  if(!rollout.enabled)throw hubError_('WRITES_DISABLED','Operational analytics is not enabled');
  if(!analyticsPermitted_(identity,rollout))throw hubError_('FORBIDDEN','Account is outside the approved analytics rollout');
  if(payload.consentVersion!==1)throw hubError_('CONSENT_REQUIRED','Current operational analytics preference required');
  if(!Array.isArray(payload.events)||payload.events.length<1||payload.events.length>20)throw hubError_('BAD_REQUEST','Invalid analytics batch');
  var now=Date.now(),expired=[],events=[];
  payload.events.forEach(function(e){
    var normalized=analyticsNormalize_(e,now);
    if(Date.parse(normalized.detail.observedAt)-(normalized.detail.activeSeconds||0)*1000<rollout.start){expired.push(normalized.id);return;}
    events.push(normalized);
  });
  var lock=LockService.getScriptLock();if(!lock.tryLock(5000))throw hubError_('BUSY','Retry operational event batch');
  try{
    var current=analyticsRollout_();
    if(!current.enabled||current.start!==rollout.start||!analyticsPermitted_(identity,current))throw hubError_('WRITES_DISABLED','Operational analytics rollout changed');
    var actor=analyticsActor_(ss,identity),sheet=hubAuditSheet_(ss),prior=analyticsRows_(ss),ids={},exports={},intervals={},opens={};
    prior.forEach(function(r){
      ids[r.id]=r;
      if(r.action==='artwork.export')exports[r.email+'|'+r.detail.exportId]=true;

      if(r.action==='workspace.open')opens[r.email+'|'+new Date(Date.parse(r.at)+7*3600000).toISOString().slice(0,10)]=true;
    });
    var rows=[],accepted=[],duplicates=[],stamp=new Date(now).toISOString();
    events.forEach(function(e){
      var d=Object.assign({},e.detail,{department:actor.department,bu:actor.bu,displayName:actor.displayName});
      if(ids[e.id]){
        if(ids[e.id].email!==actor.email||ids[e.id].action!==e.action||ids[e.id].jobId!==e.jobId||Number(ids[e.id].revision)!==Number(e.revision)||ids[e.id].detail&&Object.keys(e.detail).some(function(k){return ids[e.id].detail[k]!==e.detail[k];}))throw hubError_('CONFLICT','Duplicate event identity mismatch');
        duplicates.push(e.id);return;
      }
      var key,seen;
      if(e.action==='artwork.export'){seen=exports;key=actor.email+'|'+d.exportId;}

      if(e.action==='workspace.open'){seen=opens;key=actor.email+'|'+new Date(now+7*3600000).toISOString().slice(0,10);}
      if(seen&&seen[key]){duplicates.push(e.id);return;}
      if(seen)seen[key]=true;
      ids[e.id]={email:actor.email,action:e.action,jobId:e.jobId,revision:e.revision,detail:e.detail};
      rows.push([e.id,stamp,actor.email,e.jobId,e.action,e.revision,e.id,'success',JSON.stringify(d)]);
      accepted.push(e.id);
    });
    if(rows.length){
      if(sheet.getLastRow()+rows.length>HUB_MAX_ROWS)throw hubError_('LIMIT','Operational log is full; archive before continuing');
      var row=sheet.getLastRow()+1;
      if(row+rows.length-1>sheet.getMaxRows())sheet.insertRowsAfter(sheet.getMaxRows(),row+rows.length-1-sheet.getMaxRows());
      sheet.getRange(row,1,rows.length,HUB_AUDIT_HEADERS.length).setValues(rows);SpreadsheetApp.flush();
    }
    return {accepted:accepted,duplicates:duplicates,expired:expired};
  }finally{lock.releaseLock();}
}
function analyticsSummary_(ss,actor,payload,demoSource){
  hubRequireTool_(actor,'reports');
  var since=String(payload.from||''),until=String(payload.to||'');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(since)||!/^\d{4}-\d{2}-\d{2}$/.test(until)||!Number.isFinite(Date.parse(since))||!Number.isFinite(Date.parse(until))||since>until||Date.parse(until)-Date.parse(since)>366*86400000)
    throw hubError_('BAD_REQUEST','Select a report period up to one year');
  var filter=String(payload.bu||'').trim().slice(0,100),brandFilter=String(payload.brand||'').trim().slice(0,80),userFilter=String(payload.user||'').trim().slice(0,254),all=demoSource?demoSource.rows:analyticsRows_(ss),start=Date.parse(since+'T00:00:00+07:00'),end=Date.parse(until+'T23:59:59.999+07:00');
  var distinct={},jobs={},users=Object.create(null),bus=Object.create(null),months=Object.create(null),active=0,downloads=0,approvals={},ready={},rev={},first={},jobDetails=[],exportFormats=Object.create(null),methods=Object.create(null),products=Object.create(null),revisionCauses=Object.create(null),firstSaveByJob={},activeBuckets={};
  all.forEach(function(r){if(r.action==='job.saved'&&!firstSaveByJob[r.detail.jobKey])firstSaveByJob[r.detail.jobKey]=r;});
  function group(target,key){return target[key]||(target[key]={key:key,jobs:{},artworks:{},revisions:{},exports:0,activeSeconds:0,quantity:0});}
  var rows=all.filter(function(r){var t=Date.parse(r.at);return t>=start&&t<=end&&(!filter||r.detail.bu===filter)&&(!brandFilter||r.detail.brand===brandFilter)&&(!userFilter||r.email===userFilter);}).sort(function(a,b){return String(a.at).localeCompare(String(b.at));});
  rows.forEach(function(r){
    var d=r.detail,k=d.jobKey,who=group(users,r.email),bu=group(bus,d.bu||'Unassigned'),month=group(months,new Date(Date.parse(r.at)+7*3600000).toISOString().slice(0,7));
    who.name=d.displayName||r.email;who.department=d.department||'Unassigned';who.bu=d.bu||'Unassigned';distinct[r.email]=true;
    if(r.action==='work.interval'){var bkey=r.email+'|'+d.bucket,used=activeBuckets[bkey]||0,n=Math.min(900-used,Number(d.activeSeconds)||0);activeBuckets[bkey]=used+n;active+=n;who.activeSeconds+=n;bu.activeSeconds+=n;month.activeSeconds+=n;return;}
    if(!k)return;
    [who,bu,month].forEach(function(g){g.jobs[k]=true;if(d.artworkReady)g.artworks[k]=true;if(r.revision>1)g.revisions[k+'|'+r.revision]=true;});
    jobs[k]=r;
    if(d.artworkReady)ready[k]=true;
    if(r.revision>1)rev[k+'|'+r.revision]=true;
    if(r.action==='job.approved'){approvals[k]=r; if(r.revision===1)first[k]=true;}
    if(r.action==='job.reopened'){delete approvals[k];delete first[k];revisionCauses['Reopened after approval']=(revisionCauses['Reopened after approval']||0)+1;}
    if(r.action==='artwork.export'){downloads++;who.exports++;bu.exports++;month.exports++;exportFormats[d.format]=(exportFormats[d.format]||0)+1;}
  });
  var qty=0,elapsed=0,elapsedCount=0;
  Object.keys(jobs).forEach(function(k){
    var r=jobs[k],d=r.detail,q=d.quantity==null?null:Number(d.quantity),currentApproval=approvals[k];
    if(q!=null){qty+=q;group(users,r.email).quantity+=q;group(bus,d.bu||'Unassigned').quantity+=q;group(months,new Date(Date.parse(r.at)+7*3600000).toISOString().slice(0,7)).quantity+=q;}
    methods[d.method||'Unassigned']=(methods[d.method||'Unassigned']||0)+1;
    var p=d.brand+' / '+d.product;products[p]=(products[p]||0)+1;
    var firstSave=firstSaveByJob[k];
    if(currentApproval&&firstSave&&Date.parse(currentApproval.detail.observedAt)>=Date.parse(firstSave.detail.observedAt)){elapsed+=(Date.parse(currentApproval.detail.observedAt)-Date.parse(firstSave.detail.observedAt))/1000;elapsedCount++;}
    jobDetails.push({jobId:r.jobId,jobKey:k,user:d.displayName||r.email,bu:d.bu,product:d.product,brand:d.brand,revision:r.revision,quantity:q,approved:!!currentApproval,updatedAt:r.at});
  });
  function summarize(g){return Object.keys(g).map(function(k){var o=g[k];return {key:k,name:o.name||k,department:o.department||'',bu:o.bu||'',jobs:Object.keys(o.jobs).length,artworks:Object.keys(o.artworks).length,revisions:Object.keys(o.revisions).length,exports:o.exports,quantity:o.quantity,activeSeconds:o.activeSeconds};}).sort(function(a,b){return b.jobs-a.jobs||a.key.localeCompare(b.key);});}
  var explicitBu=demoSource?{}:analyticsBuMap_(ss),registered=demoSource?demoSource.registered:hubUsers_(ss).rows.filter(function(u){return String(u.status).trim().toLowerCase()==='active';}).map(function(u){var email=String(u.email).trim().toLowerCase();return {email:email,name:u.display_name||email,department:u.department||'',bu:explicitBu[email]||''};});
  return {from:since,to:until,registered:registered,demo:!!demoSource,demoJobCount:demoSource?100:0,scope:demoSource?'DEMO ONLY — 100 synthetic jobs; no production activity data accessed or written. All names, quantities, and events are fictional.':'Operational events from verified company accounts and Owner; no legacy local drafts; requested/recorded quantity, not actual production; approvals recorded in selected period; time estimated from observed work intervals',enabled:demoSource?false:analyticsEnabled_(),events:rows.length,
    totals:{users:Object.keys(distinct).length,jobs:Object.keys(jobs).length,artworks:Object.keys(ready).length,revisions:Object.keys(rev).length,approved:Object.keys(approvals).length,firstPass:Object.keys(first).length,exports:downloads,quantity:qty,activeSeconds:active,averageApprovalSeconds:elapsedCount?Math.round(elapsed/elapsedCount):null,approvalSample:elapsedCount},
    users:summarize(users),bus:summarize(bus),months:summarize(months).sort(function(a,b){return a.key.localeCompare(b.key);}),availableYears:Array.from(new Set(all.map(function(r){return new Date(Date.parse(r.at)+7*3600000).toISOString().slice(0,4);}))).sort(),availableBUs:Array.from(new Set(all.map(function(r){return r.detail.bu||'Unassigned';}))).sort(),availableBrands:Array.from(new Set(all.map(function(r){return r.detail.brand||'';}).filter(Boolean))).sort(),availableUsers:Array.from(new Set(all.map(function(r){return r.email;}))).sort().map(function(email){return {key:email,name:(all.find(function(r){return r.email===email;}).detail.displayName||email)};}),formats:exportFormats,methods:methods,products:products,revisionCauses:revisionCauses,details:jobDetails.slice(0,500),detailsTruncated:jobDetails.length>500};
}

// An isolated, deterministic, in-memory demo. Never insert into any Sheet, never read
// real activity, real BU mappings or employee names, and never return demo rows to live API.
function analyticsDemoSource_(now){
  var today=new Date(now+7*3600000).toISOString().slice(0,10),y=Number(today.slice(0,4)),m=Number(today.slice(5,7));
  var start=Date.UTC(y,m-3,1),end=Date.parse(today+'T00:00:00Z'),span=Math.max(1,Math.floor((end-start)/86400000));
  var bus=['DEMO BU • Writing','DEMO BU • Art','DEMO BU • Office','DEMO BU • Export'];
  var brands=['DEMO Quantum','DEMO Master Art','DEMO Elephant','DEMO Kioku','DEMO Elfen'];
  var users=Array.from({length:10},function(_,i){var n=String(i+1).padStart(2,'0');return {email:'demo-'+n+'@example.invalid',name:'DEMO User '+n,department:'DEMO Team '+(i%3+1),bu:bus[i%4]};});
  var rows=[],seq=0,exportIndex=0;
  // Weighted deterministic distribution makes comparisons meaningful, while keeping
  // all 100 jobs synthetic and reproducible. No real employee, customer or SKU data.
  function weightedIndex(weights,index){
    var sum=0;for(var k=0;k<weights.length;k++){sum+=weights[k];if(index<sum)return k;}return weights.length-1;
  }
  var userWeights=[17,14,12,11,10,9,9,7,6,5],methodWeights=[45,25,20,10],skuWeights=[18,14,12,10,9,8,7,6,5,4,4,3];
  function record(user,action,t,jobId,revision,detail){
    var at=new Date(t-7*3600000).toISOString();
    rows.push({id:'DEMO-E-'+String(++seq).padStart(4,'0'),at:at,email:user.email,jobId:jobId||'',action:action,revision:revision||0,
      detail:Object.assign({schema:'sccustom.analytics.v1',observedAt:at,department:user.department,bu:user.bu,displayName:user.name},detail||{})});
  }
  for(var i=0;i<100;i++){
    var u=users[weightedIndex(userWeights,(i*37)%100)],day=start+Math.floor(i*span/99)*86400000,baseTime=day+(9*60+(i%5)*30)*60000;
    var id='DEMO-'+String(i+1).padStart(4,'0'),ready=i%5!==0,rev=1,methodIndex=weightedIndex(methodWeights,(i*31+13)%100),method=['Silkscreen','Engraving','Folder','Sleeve'][methodIndex],skuIndex=weightedIndex(skuWeights,(i*43+7)%100),qty=(methodIndex<2?100+(i*37%1700):null),details={jobKey:id,brand:brands[skuIndex%brands.length],product:'DEMO SKU '+String(101+skuIndex),method:method,quantity:qty,artworkReady:ready};
    if(!rows.some(function(row){return row.email===u.email&&row.action==='workspace.open';}))record(u,'workspace.open',baseTime-60000,'',0,{});
    record(u,'job.saved',baseTime,id,rev,details);
    var seconds=30+(i*17%420);
    record(u,'work.interval',baseTime+15*60000,id,rev,Object.assign({},details,{activeSeconds:seconds,bucket:Math.floor((baseTime+15*60000-7*3600000)/900000)}));
    if(ready&&i%4===0){
      record(u,'job.approved',baseTime+25*60000,id,rev,details);
      rev=2;if(qty!==null)qty+=25;details=Object.assign({},details,{quantity:qty});
      record(u,'job.reopened',baseTime+40*60000,id,rev,details);
      record(u,'job.saved',baseTime+55*60000,id,rev,details);
    }
    var approvalDelay=(rev>1?75:35)+(i*13)%66;
    if(ready&&i%3!==0)record(u,'job.approved',baseTime+approvalDelay*60000,id,rev,details);
    if(ready&&i%4!==1){var outputIndex=(exportIndex++*17)%60,format=outputIndex<30?'draft-pdf':outputIndex<50?'draft-png':'production-svg';record(u,'artwork.export',baseTime+Math.max(120,approvalDelay+10)*60000,id,rev,Object.assign({},details,{format:format,exportId:'DEMO-EXPORT-'+id}));}
  }
  return {rows:rows.sort(function(a,b){return a.at.localeCompare(b.at);}),registered:users};
}
function analyticsDemo_(actor,payload){
  hubRequireTool_(actor,'reports');
  return analyticsSummary_(null,actor,payload,analyticsDemoSource_(Date.now()));
}

/** Called exclusively from Bridge.html; client-provided actor and role are ignored. */
function hubRpc(request) {
  try {
    if (!request || typeof request !== 'object' || Array.isArray(request)) {
      throw hubError_('BAD_REQUEST','Invalid request');
    }
    var action=String(request.action || '');
    if (HUB_ACTIONS.indexOf(action) < 0) {
      throw hubError_('NOT_IMPLEMENTED','Action not supported in Phase 3.2');
    }
    var payload=request.payload == null ? {} : request.payload;
    if (typeof payload !== 'object' || Array.isArray(payload)) throw hubError_('BAD_REQUEST','Invalid payload');
    var config=hubConfig_();
    var identity=(action==='analytics.record'||action==='analytics.check')&&payload.credentialType==='profile'
      ?analyticsProfileIdentity_(request.idToken,config):verifyIdentity_(request.idToken,config);
    var ss=SpreadsheetApp.openById(config.spreadsheetId);
    if(action==='analytics.record')return {ok:true,data:analyticsRecord_(ss,identity,payload)};
    if(action==='analytics.check')return {ok:true,data:analyticsCheck_(ss,identity)};
    var actor=hubActor_(ss,identity);
    var result;
    switch(action) {
      case 'auth.me': result=actor; break;
      case 'system.health': result=hubHealth_(ss,config,actor); break;
      case 'jobs.list': hubRequireTool_(actor,'myJobs'); result=hubListJobs_(ss,payload); break;
      case 'jobs.get': hubRequireTool_(actor,'myJobs'); result=hubLoadJob_(ss,config,payload); break;
      case 'revisions.list': hubRequireTool_(actor,'myJobs'); result=hubRevisionList_(ss,payload); break;
      case 'members.list': result=hubMemberList_(ss,actor,config); break;
      case 'members.save': result=hubMemberSave_(ss,actor,config,payload); break;
      case 'analytics.summary': result=analyticsSummary_(ss,actor,payload); break;
      case 'analytics.demo': result=analyticsDemo_(actor,payload); break;
      case 'analytics.bu.save': result=analyticsSaveBu_(ss,actor,config,payload); break;
      default: throw hubError_('NOT_IMPLEMENTED','Unsupported action');
    }
    return {ok:true,data:result};
  } catch(err) {
    var code=err && err.hubCode ? err.hubCode : 'SERVER_ERROR';
    // No token, raw stack, spreadsheets, or Drive identifiers exposed in errors.
    var message=err && err.hubCode ? err.message : 'Backend operation failed';
    return {ok:false,error:{code:code,message:message}};
  }
}
