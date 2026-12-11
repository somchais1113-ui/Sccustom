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
var HUB_ACTIONS = ['auth.me','system.health','jobs.list','jobs.get','revisions.list','members.list','members.save'];
var HUB_MAX_ROWS = 10000;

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

function hubActor_(ss, identity) {
  var users = hubTable_(ss,'USERS');
  var matched = users.filter(function(u) {
    return String(u.email || '').trim().toLowerCase() === identity.email;
  });
  var user = matched[0];
  var role = String(user && user.role || '').trim();
  if (matched.length !== 1 || String(user.status || '').trim().toLowerCase() !== 'active' ||
      HUB_ROLES.indexOf(role) === -1 || (identity.owner && role !== 'Admin')) {
    throw hubError_('FORBIDDEN', 'Account is not an active approved Hub user');
  }
  return {email:identity.email,role:role,owner:identity.owner,displayName:user.display_name || ''};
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
  return {database:'ok',projectsFolder:'ok',schemaVersion:'1',actorRole:actor.role,writeEnabled:false};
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
function hubMemberList_(ss, actor, config) {
  hubRequireAdmin_(actor,config);
  return {writeEnabled:hubMemberWritesEnabled_(),members:hubTable_(ss,'USERS').filter(function(u){return !!u.email;}).map(function(u){
    return {email:u.email,displayName:u.display_name,role:u.role,status:u.status,owner:String(u.email).trim().toLowerCase()===config.ownerEmail,protected:String(u.email).trim().toLowerCase()===config.ownerEmail || (!actor.owner && String(u.role).trim()==='Admin')};
  })};
}
function hubMemberSave_(ss, actor, config, payload) {
  hubRequireAdmin_(actor,config);
  if(!hubMemberWritesEnabled_()) throw hubError_('WRITES_DISABLED','Member management is read-only until enabled by the deployment owner');
  var email=hubSafeText_(payload.email,254).toLowerCase();
  var name=hubSafeText_(payload.displayName,100);
  var role=hubSafeText_(payload.role,20);
  var status=hubSafeText_(payload.status,20);
  var mode=hubSafeText_(payload.mode,10);
  // Formula-safe values, immutable owner, exact company domain; Owner controls Admin.
  if(!/^[a-z0-9][a-z0-9._+-]*@dhas\.com$/.test(email) || email===config.ownerEmail ||
      /^[=+@'-]/.test(name) || !name || !HUB_ROLES.includes(role) ||
      !['active','disabled'].includes(status) || !['add','update'].includes(mode)){
    throw hubError_('BAD_REQUEST','Invalid member details or role');
  }
  var lock=LockService.getScriptLock();
  if(!lock.tryLock(10000)) throw hubError_('BUSY','Please retry member management');
  try {
    // Re-read the authoritative table inside the lock; never derive permissions from the client.
    var current=hubActor_(ss,{email:actor.email,owner:actor.email===config.ownerEmail});
    hubRequireAdmin_(current,config);
    var sheet=ss.getSheetByName('USERS');
    var expected=['email','display_name','role','status','created_at','updated_at'];
    if(!sheet || sheet.getLastColumn()!==expected.length || sheet.getLastRow()<1 || sheet.getLastRow()>HUB_MAX_ROWS)
      throw hubError_('BAD_SCHEMA','Invalid USERS schema');
    var range=sheet.getRange(1,1,sheet.getLastRow(),expected.length).getDisplayValues();
    if(expected.some(function(key,index){return range[0][index]!==key;}))
      throw hubError_('BAD_SCHEMA','Invalid USERS column order');
    var matches=[];
    for(var i=1;i<range.length;i++)if(String(range[i][0]).trim().toLowerCase()===email)matches.push(i);
    if(matches.length>1)throw hubError_('BAD_SCHEMA','Duplicate member email');
    if(!current.owner && (role==='Admin' || (matches.length===1 && String(range[matches[0]][2]).trim()==='Admin'))) throw hubError_('FORBIDDEN','Only Owner may assign or edit Admin roles');
    if(mode==='add' && matches.length)throw hubError_('CONFLICT','Member already exists');
    if(mode==='update' && matches.length!==1)throw hubError_('NOT_FOUND','Member not found');
    if(mode==='add' && sheet.getLastRow()>=HUB_MAX_ROWS)throw hubError_('LIMIT','Member table is full');
    var now=new Date().toISOString();
    if(mode==='add'){
      sheet.appendRow([email,name,role,status,now,now]);
    }else{
      var row=matches[0]+1;
      // The original email and creation date remain unchanged.
      sheet.getRange(row,2,1,3).setValues([[name,role,status]]);
      sheet.getRange(row,6,1,1).setValue(now);
    }
    SpreadsheetApp.flush();
    return {email:email,displayName:name,role:role,status:status};
  }finally{lock.releaseLock();}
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
    var identity=verifyIdentity_(request.idToken,config);
    var ss=SpreadsheetApp.openById(config.spreadsheetId);
    var actor=hubActor_(ss,identity);
    var result;
    switch(action) {
      case 'auth.me': result=actor; break;
      case 'system.health': result=hubHealth_(ss,config,actor); break;
      case 'jobs.list': result=hubListJobs_(ss,payload); break;
      case 'jobs.get': result=hubLoadJob_(ss,config,payload); break;
      case 'revisions.list': result=hubRevisionList_(ss,payload); break;
      case 'members.list': result=hubMemberList_(ss,actor,config); break;
      case 'members.save': result=hubMemberSave_(ss,actor,config,payload); break;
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
