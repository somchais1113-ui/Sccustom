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
      case 'jobs.list': hubRequireTool_(actor,'myJobs'); result=hubListJobs_(ss,payload); break;
      case 'jobs.get': hubRequireTool_(actor,'myJobs'); result=hubLoadJob_(ss,config,payload); break;
      case 'revisions.list': hubRequireTool_(actor,'myJobs'); result=hubRevisionList_(ss,payload); break;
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
