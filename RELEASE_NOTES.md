# SCCUSTOM v1.1.5 — Release notes

- Added a responsive 14-language selection modal with local UI phrase packs. Core navigation, workflow and major Print Studio actions are localized; deeper technical strings use English fallback where applicable. No third-party translation API.
- Language preference persists on the same browser without changing saved jobs, artwork files, customer content or physical printing specifications.
- The SCCUSTOM header wordmark is upright; orange underline is straight. Existing editor layout and production gates remain unchanged.
- Added a dedicated automated quality-check workflow for pull requests and source pushes.

# SCCUSTOM v1.1.4 — Release notes

- Step 3 has a focused Print Studio layout with job context, product-first preview, setup, inspector and a single primary review action.
- Preview switches between pen mockup and measured safe-area view. Swatches focus an existing ordered variant without changing the ordered set.
- Placement status and production export readiness are displayed independently. Blockers link to the relevant controls.
- Existing projects, branding, print profiles, proofs, production exports and other stages are retained.

## v1.1.3 — Previous release

- Added Design-owned production profiles by product, method and print location with asymmetric safe margins.
- The editor supports logo, text, or a horizontal logo/text pair. It maintains aspect ratio and provides controlled position, gap and relative text height.
- Tracking is applied to generated outlines only when the font run can preserve character groups.
- Added a manual Design-review ZIP and pending status. Production SVG/ZIP is gated by a verified profile, current artwork approval and applicable preflight checks.
- Brand dropdown, existing job format and saved brand configuration remain compatible. New guides do not appear in production exports.

## v1.1.2 — Previous release

- Replaced the vertical brand list with a native dropdown and current-brand image/name above it.
- The dropdown updates the document preview and both PDF headers without changing the selected product or print artwork.
- Improved on-screen typography, secondary-text contrast, wrapping and narrow-screen layout. Physical print dimensions and A4 layout are unchanged.
- Managed logo configuration and saved jobs remain compatible with v1.1.1. Preserve your existing configured file and brand assets when updating the site.

## v1.1.1 — Previous release

- Template header logos now come only from the version-controlled list in `config/brand-logos.js`.
- Unset or broken logo files cannot be selected. Customer Proof and Production Spec require a configured logo.
- The supplied package does not include confirmed current marks. Enable the brands after adding their assets. The old Quantum sample is not used as a header fallback.
- Customer artwork uploads, project storage and artwork-only SVG/ZIP exports are unchanged.
- Existing jobs with an unset brand or a legacy per-job header need a new selection before opening a branded PDF.

## v1.1.0 — Previous release

## New
- Text-only Artwork mode, font specimen dropdown (6 Thai-capable families).
- On-demand text to real SVG glyph paths using a user-supplied licensed TTF/OTF font and pinned external library; original text stays editable.
- Brand catalog with Quantum, Elephant, Elfen, Uni, Mitsubishi, Master Art, Ultimatum, Artifact.
- Product Admin for adding product masters and importing 1–12 colour-variant images. Images are scaled to 1600 × 533 WebP and stored locally.
- Export / Import custom Product Catalog JSON and standardized image naming.
- Optional per-user Google Drive OAuth connection, manual Save / List / Open jobs; snapshots grouped by revision.
- Existing V1 Artwork workflow, Brand Header Selector, variant handling, A4 proofs and SVG 1:1 retained.

## Still pilot / not production-certified
- Production files require supplier/prepress verification, native spot-color separation and product physical calibration.
- Actual font conversion needs Internet for its JavaScript engine and a font uploaded by the user; Thai marks must be checked.
- Product Admin is local browser storage (not shared company catalog).
- Google Drive Sync requires your own OAuth Client ID and is not enterprise role-based collaboration.
- No complete browser End-to-End or real OAuth live-account validation was conducted for this ZIP.

## Migration
- Upload contents over the existing GitHub Pages root, committing to `main`.
- Existing jobs persist for the same origin and browser in `localStorage`; export important JSON backups before upgrade.
- Read `README.md` and `docs/` before enabling Cloud access.

## Product selection and SMOOTH 05 preview correction (2026-12-15)

- Display the model as `QTM-SMOOTH 05` (brand code + series; use the existing model code if no series is supplied). Product ID, colour SKUs and existing project selections remain unchanged.
- Show every registered colour photo before artwork placement. The checkboxes share the same job selection with the colour/ink stage and proof exports.
- Separate Order Information, orange Product Specs, and the blue Product Master/colour gallery. Increase the work type and model controls.
- Use the six PSD-derived `*_v002.webp` previews, cropped to 1300 × 202 px with the barrel centred. Existing jobs migrate only exact bundled v001 photo references; custom photos and original PSDs stay unchanged.
- Extend the reversible sticker clone-patch to the six inspected SMOOTH 05 photos. It works on the original web-photo coordinate system before flipping the side or exporting. Do not apply that profile to unrelated images.
- SMOOTH 05 remains reference-only until actual product length and print-area dimensions are confirmed. The on-screen ruler is a reference and does not certify physical length.

### Follow-up — free placement and Product field regression (2026-12-15)
- Keep the artwork's size/frame separate from its position on the complete pen photo. On-pen pointer dragging must move in both X and Y, in physical reference millimetres, while the zoomed print-area editor retains its local composition controls.
- Auto Print Area is an image-silhouette estimate around the current artwork centre, not a certified silk-screen area. If image analysis cannot identify a silhouette, report the artwork's measured dimensions instead; manual Master/reference dimensions remain editable. A moved reference position cannot unlock production approval.
- The **Product** field itself must list all and only selected SKU / colour labels, not just model and not only labels underneath the pen photos. Keep Preview, Draft PNG/PDF and Customer Proof consistent; avoid fabricated SKUs or nib data.
- Remove redundant nib/type fields from the creation flow. Do not show a missing quantity reminder in artwork proof review; production considerations remain separate.
- Regression coverage includes vertical pointer displacement, image analysis, and selected-colour header contents in both document renderers.

### Artwork proof cleanup and AI Assist entry (2026-12-15)
- Hide the duplicate print-area issue from the review checklist only; do not bypass the actual production validation or change Auto Print Area geometry.
- Remove the technical placement/status footer and sticker fallback line from pen artwork preview, draft PNG/PDF, customer proof and remove the duplicate sticker remark from Production Spec PDF. Preserve the Sticker field, SKU lines, dimensions, draft filename, export audit and the editor's sticker-status feedback.
- Add the red head-only AI Assist mascot beside Save Draft. Its expandable panel is a UI placeholder for Google Chat, Gmail and future services; no external account authorization, messages or AI network calls.
