# SCCUSTOM Phase 3.2 — Central Hub API and Authentication

Status: Implemented in GitHub feature branch; not yet deployed to Google Apps Script. Live end-to-end authentication remains unverified.

## Components

- backend/apps-script/Code.gs: authenticated read-only service.
- backend/apps-script/Bridge.html: exact-origin postMessage bridge to google.script.run.
- backend/apps-script/appsscript.json: read-only Drive and Sheets plus UrlFetch scopes.
- hub-client.js and hub-page.js: browser transport and GIS sign-in.
- hub.html: independent, read-only pilot screen, without changing existing artwork editor behavior.
- config/hub-config.js: public, intentionally blank deployment identifiers.
- tests/hub-backend.test.mjs: offline unit/security tests with mocked Google Apps Script services.

## Security design

- Google ID token checked server side via Google tokeninfo endpoint, with aud equal to configured OAuth Web Client ID, valid iss and exp, email_verified and hd=dhas.com. Browser-provided role/email are ignored.
- USERS sheet is the source of authorization: exact email, role Admin/Manager/Designer/Sales, status active. Empty USERS sheet means deny all.
- All APIs require approved users. Allowed actions: auth.me, system.health, jobs.list, jobs.get, revisions.list.
- Write methods for jobs, revisions and logs are intentionally disabled until 3.3–3.5.
- jobs.get accepts job ID, not arbitrary browser file ID, and checks file ancestry under 01_PROJECTS.
- iframe checks source and origin, and the browser targets verified origin, never wildcard, when sending credentials.
- Google recommends JWT libraries for production verification. The tokeninfo endpoint is a pilot arrangement and needs production review.
- Access tokens/ID tokens are not persisted to the browser storage or logs.
- Security of API does NOT compensate for publicly shared Drive content.

## Existing live resources

Central folder: https://drive.google.com/drive/folders/1HF2rNxNj5xmpO7I9tICuV0KDV2XKzyhF

Database: https://docs.google.com/spreadsheets/d/13OH6pmt-HdAOIzgrVa3IfB8dHttPaK7tfIwwDXzsC9g/edit

Projects folder: https://drive.google.com/drive/folders/1bp_m9McEoVVm3SysRLpvx9xpO-LUId64

CAUTION: The Drive folder was previously observed with Anyone with link / Writer. Change it to restricted or organization-only before entering any real customer data.

## Required one-time Google admin setup

1. Log in with the intended company-controlled account. Open script.google.com and create a standalone Apps Script project SCCUSTOM_CENTRAL_HUB_API.
2. Copy Code.gs and Bridge.html from backend/apps-script. Create an Apps Script HTML file named Bridge. Turn on manifest view and use the provided appsscript.json.
3. Set Script Properties:
   GOOGLE_WEB_CLIENT_ID = an OAuth 2.0 Web Client ID created in your approved Google Cloud project
   ALLOWED_PARENT_ORIGIN = https://somchais1113-ui.github.io
   SPREADSHEET_ID = 13OH6pmt-HdAOIzgrVa3IfB8dHttPaK7tfIwwDXzsC9g
   PROJECTS_FOLDER_ID = 1bp_m9McEoVVm3SysRLpvx9xpO-LUId64
4. In Google Cloud, configure Google OAuth consent appropriately for the dhas.com organization and register an OAuth Web application client whose Authorized JavaScript Origin is https://somchais1113-ui.github.io . Never commit client secrets or tokens.
5. In SCCUSTOM_DATABASE / USERS, enter your REAL admin email, a display name, role Admin, and status active. Do not enter invented placeholder emails. Add each user explicitly; matching the domain alone is insufficient.
6. Deploy Apps Script as a Web App, executing as Me (the trusted database owner). Configure access to be compatible with the GitHub-hosted iframe. Publicly loadable iframe does not imply accessible data because the server requires an authorized ID token and USERS record, but minimize deployment accessibility where your Google Workspace policies permit.
7. Authorize the Sheets read-only, Drive read-only and URL fetch permissions requested in the manifest. Copy the actual /exec Web App URL.
8. After deployment, put the /exec URL in config/hub-config.js bridgeUrl and the same OAuth Web Client ID in googleWebClientId. This change should be reviewed in a separate PR.
9. After merging, visit https://somchais1113-ui.github.io/Sccustom/hub.html and sign in with the approved admin. Verify health and jobs search. Try a disabled dhas.com user and an external account: both must be denied.
10. Apps Script edits can be published through Deploy > Manage deployments > Edit > New version while preserving the published /exec URL.

## Test and go-live gates

Run npm test and npm run check. Mock-based tests are not live Google Auth tests. Before rollout, check real browser login, OAuth consent, iframe handshake, approved/unapproved roles, Google Workspace ownership, Drive ACLs, and load behavior. The old individual Drive sync and existing artwork workflow remain unchanged.

## Remaining phases

3.3 Central Save and Auto Save: revision conflict prevention, idempotency, Drive snapshots, recovery.
3.4 Smart Search and Open: connect Hub search and load into existing artwork editor.
3.5 Revision History and Digital Footprint: restores, activity events, export audit.
3.6 Multi-user and Security/Performance QA: real user tests, load tests, Drive ACL restrictions and production-grade token verification.
3.7 Production Release: merge after passing integration, security and regression QA.
