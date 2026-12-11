# SCCUSTOM Phase 3.2 — Central Hub API and Authentication

Status: Implemented in GitHub; not yet deployed to Google Apps Script. Live end-to-end authentication remains unverified.

## Components

- backend/apps-script/Code.gs: authenticated service (project reads only, opt-in member administration).
- backend/apps-script/Bridge.html: exact-origin postMessage bridge to google.script.run.
- backend/apps-script/appsscript.json: read-only Drive, Sheets write access for the approved USERS operations, plus UrlFetch scopes.
- hub-client.js and hub-page.js: browser transport and GIS sign-in.
- hub.html: independent, read-only pilot screen, without changing existing artwork editor behavior.
- config/hub-config.js: public, intentionally blank deployment identifiers.
- tests/hub-backend.test.mjs: offline unit/security tests with mocked Google Apps Script services.

## Security design

- Google ID token checked server side via Google tokeninfo endpoint, with aud equal to configured OAuth Web Client ID, valid issuer, expiry, subject and verified email. Permit the exact configured Gmail owner with no Workspace domain, or a verified DHAS Workspace account with hd=dhas.com. Browser-provided role/email are ignored.
- USERS sheet is the source of authorization: exact email, role Admin/Manager/Designer/Sales, status active. Empty USERS sheet or missing owner configuration means deny all. Admin requires both the exact server-configured Gmail account and one active Admin record. Other Gmail accounts and non-owner Admin rows are denied. The owner address belongs in Script Properties, not public client config.
- All APIs require approved users. Allowed actions: auth.me, system.health, jobs.list, jobs.get, revisions.list.
- Write methods for jobs, revisions and logs are intentionally disabled until 3.3–3.5.
- jobs.get accepts job ID, not arbitrary browser file ID, and checks file ancestry under 01_PROJECTS.
- iframe checks source and origin, and the browser targets verified origin, never wildcard, when sending credentials.
- Google recommends JWT libraries for production verification. The tokeninfo endpoint is a pilot arrangement and needs production review.
- Access tokens/ID tokens are not persisted to the browser storage or logs.
- Security of API does NOT compensate for publicly shared Drive content.

## Data access

Keep Drive and the database restricted. Resolve their IDs out of band and put them only in deployment configuration. Use synthetic records for staging and do not change the company Workspace pilot or its sharing policy.

## Required one-time Google admin setup

1. Log in with the approved deployment owner who can read the target resources. Open script.google.com and create a standalone Apps Script project SCCUSTOM_CENTRAL_HUB_API.
2. Copy Code.gs and Bridge.html from backend/apps-script. Create an Apps Script HTML file named Bridge. Turn on manifest view and use the provided appsscript.json.
3. Set Script Properties:
   GOOGLE_WEB_CLIENT_ID = an OAuth 2.0 Web Client ID created in your approved Google Cloud project
   ALLOWED_PARENT_ORIGIN = https://somchais1113-ui.github.io
   HUB_OWNER_EMAIL = exact approved Gmail owner address (private Script Property)
   SPREADSHEET_ID = restricted database ID
   PROJECTS_FOLDER_ID = restricted Projects folder ID
4. In Google Cloud, configure an approved OAuth audience that admits the owner Gmail (an Internal-only Workspace client cannot do this). For testing, allow only the designated test accounts where the provider requires an allowlist, and register an OAuth Web application client whose Authorized JavaScript Origin is https://somchais1113-ui.github.io . Never commit client secrets or tokens.
5. In SCCUSTOM_DATABASE / USERS, enter your REAL admin email, a display name, role Admin, and status active. Do not enter invented placeholder emails. Add each user explicitly; matching the domain alone is insufficient.
6. Deploy Apps Script as a Web App, executing as Me (the trusted database owner). Configure access to be compatible with the GitHub-hosted iframe. Publicly loadable iframe does not imply accessible data because the server requires an authorized ID token and USERS record, but minimize deployment accessibility where your Google Workspace policies permit.
7. Authorize the Sheets, Drive read-only and URL fetch permissions requested in the manifest. Copy the actual /exec Web App URL.
8. After deployment, put the /exec URL in config/hub-config.js bridgeUrl and the same OAuth Web Client ID in googleWebClientId. This change should be reviewed in a separate PR.
9. After merging, visit https://somchais1113-ui.github.io/Sccustom/hub.html and sign in with the approved admin. Verify health and jobs search. Confirm the exact owner can sign in as Admin. Try a different Gmail, an unlisted or disabled DHAS user, and a non-owner Admin row: all must be denied.
10. Apps Script edits can be published through Deploy > Manage deployments > Edit > New version while preserving the published /exec URL.

## Test and go-live gates

Run npm test and npm run check. Mock-based tests are not live Google Auth tests. Before rollout, check real browser login, OAuth consent, iframe handshake, approved/unapproved roles, Google Workspace ownership, Drive ACLs, and load behavior. The old individual Drive sync and existing artwork workflow remain unchanged.

## Remaining phases

3.3 Central Save and Auto Save: revision conflict prevention, idempotency, Drive snapshots, recovery.
3.4 Smart Search and Open: connect Hub search and load into existing artwork editor.
3.5 Revision History and Digital Footprint: restores, activity events, export audit.
3.6 Multi-user and Security/Performance QA: real user tests, load tests, Drive ACL restrictions and production-grade token verification.
3.7 Production Release: merge after passing integration, security and regression QA.

## Admin member management

Open Artwork Studio → Preferences → Admin, or /admin.html. This independent page uses the exact same Google identity check and authoritative USERS sheet. It does not claim that the local Artwork Studio is protected by Hub login. Only the verified owner Admin may access members.list or members.save; the latter is disabled until the owner sets HUB_MEMBER_WRITES_ENABLED=true in Apps Script Script Properties. Deploy the revised Code.gs, Bridge and manifest, authorize the Sheets scope, and test the admin account before enabling the flag. The configuration remains blank until the approved OAuth client ID and /exec deployment URL are supplied. No secrets should enter public config.

The admin may add company members (@dhas.com), set Sales/Designer/Manager roles, and activate/disable existing members. Email is immutable, owner cannot be changed, no additional Admin role is allowed, and member records are never deleted. Job/revision writes remain disabled. USERS must have the exact canonical header ordering email, display_name, role, status, created_at, updated_at. Member permissions are applied server-side on each Hub action; local editor permissions and role-specific project capabilities are not implemented in this release.
