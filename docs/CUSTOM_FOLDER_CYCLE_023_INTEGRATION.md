# Custom Folder Studio — Cycle 02.3 compatibility audit and Step 01 integration

**Source baseline:** main `5fd59649550f036dae306458484587d086efe917` (#118).  
**Prior folder final retest:** `1d26ecc8fc3e67a41df5ea70d5bfe61ae3e97713` (PR #111).  
**Previous Step 01 draft:** `f4fa87d4b66977a41348fb5e0c044fab023bf866` (PR #116).  
**Design input:** user-supplied Cycle 02.3 / 0.2.3 ZIP, SHA-256 `5b7fc4dcbc8b40a746109d179e1d304fd433041abe387779a266f294cfb6bc05`. The ZIP is not added to this public repository.

## Baseline finding

PR #111 is recorded as merged, but main's actual folder files differ from its final retest. This audit compared files, not just merge metadata. Five folder implementation files and the browser QA script had missing V09 changes; PR #116 modified only two layout files. Restore the audited folder-specific V09 files, retain main's newer non-folder changes, then integrate the new product layout. Do not merge the old PR as a substitute for the integration.

## Compatibility matrix

| Domain | Prototype 02.3 | SCCUSTOM source / integration decision |
|---|---|---|
| Shell | Standalone rail with example user and placeholder nav | Preserve existing authenticated/guest application rail, routes, language, privacy and other tools. |
| Layout | Four steps; central preview + contextual right panel; tools on step 3 | Dedicated Step 01 DOM layout (not just repositioning the old 3-column markup); preserve prior V09 step 2–4 behavior for subsequent visual cycles. |
| Data | In-memory state, demo logo/text, quantity, price | Existing sanitized job state and persist path. Do not create demo artwork, pricing, MOQ or unsupported sheet capacity claims. |
| Dimensions | Independently editable front/back, hinge and board thickness | Keep production reference masters and real-mm calculations, cover sync, independent inside/outside bleed and wrap. Prototype dimensions are not approved specifications. |
| Material | Four PBR profiles, single main color, liner | Retain Duraplast, PP, PVC, Paper, Printed Paper, Custom; independent outside/inside/spine surface, linking, material code, finish and printing technique; restore 23 reference colors. |
| Model | Three.js 0.180.0 rounded procedural sample, clamped front width/height/spine; ignores independent back width, hinge, user artwork and real pocket/hole placements in normalized spec | Keep geometry/asset-aware Three.js 0.160.1 preview. Restore V09 metal edge, pocket visibility, actual hole geometry and camera fit. Adopt demand-based drawing, visibility pause, scroll zoom, reset and orbit retention; defer new PBR geometry/texture cache/adaptive quality until parity proven. |
| Artwork | In-memory sample layer list; text/logo/image; JSON export | Existing independent outside/inside/spine, aspect lock, placement, physical pocket/notch/hole, opacity, alignment, layer order, and original-byte storage. |
| Preflight | Bounds only; no validated CMYK/DPI | Existing mm-based checks (bleed, wrap, collisions, DPI warning), customer proof, technical SVG, print/PDF handoff and ZIP SHA-256 original integrity. Still not press ready; PDF/X-4/ICC/spot colors unvalidated. |
| Privacy | No real consent/auth integration | Keep main consent; V09 folder-specific privacy clearance restored. |
| Delivery | Standalone ZIP | Integration branch with CI; no production release. Folder entrypoint cache keys updated. |

### Master dimensions (front × height, mm)

| Preset | Prototype | SCCUSTOM retained | SCCUSTOM board unfolded |
|---|---:|---:|---:|
| Portfolio 19 | 231 × 310; hinge 8 | 231 × 310; hinge 2 | 485 × 310 |
| Binder 35 | 244 × 320; hinge 10 | 246 × 320; hinge 6.5 | 540 × 320 |
| Lever Arch 96 | 300 × 320; hinge 10 | 277 × 320; hinge 0 | 650 × 320 |

The SCCUSTOM master remains reference-only until production verifies it. For Lever Arch, existing 15 mm wrap + 3 mm bleed each side yields 686 × 356 mm artwork. Prototype board width is 716 mm, so directly copying its model would change the production geometry.

## Prototype browser findings (unmodified source)

Chromium 143.0.7499.0, real headless WebGL (SwiftShader software renderer). Direct CDN requests failed with ERR_EMPTY_RESPONSE in the test environment; repeat intercepted only Three.js CDN paths using the same pinned official npm package 0.180.0. Google Fonts did not load, so the browser used fallback fonts. This is not a hardware-GPU benchmark or an end-to-end CDN availability certification.

- Source smoke and module syntax: pass.
- 12 browser checks: 7 pass, 5 fail. 3D initialized, all 3 presets selected, orbit/zoom/reset/quality/lighting, material/colors/toggle state, text/SVG/align and JSON download succeeded. 375 px passed the measured viewport check.
- **Blocker:** render toolbar intercepts the outside-view button at 1440 px; measured overlap at 1440/1024/768 px (8035/11568/11300 square CSS pixels, rounded). On 1440 px the opened visual model extends below the viewport; the sample's appearance is not the approved closed folder reference.
- **Blocker:** 2D zoom percentage changes but the rendered SVG image scale did not change.
- No uncaught JavaScript page errors; one Google Fonts network failure and two invalid color input warnings (#fff).
- Renderer diagnostics recorded 19 draw calls, 10066 triangles, 21 geometries, 5 textures on first model; after switching material the texture count was 9 (cache retains profiles) and balanced resolution scaled to 0.8. The 10.9 FPS sample from software rendering is not representative of a customer GPU; 20-second comparative GPU benchmark and memory plateau remain pending.
- Source inspection: sample artwork layer positions are not real production surfaces; no AI/PDF conversion in this cycle; accessory changes are not represented in normalized renderer spec. Do not port the prototype's estimates or production data.

## Integration validation and release gates

- Main regression baseline: 178 passed, 0 failed. Final integration regression: 179 passed, 0 failed; JavaScript syntax check clear; 3 Python tests passed on the integration baseline.
- Local real Chromium check of initial integration: 9/9 browser groups passed, zero page errors. Product selection, custom sizes with sync/unlock, actual SVG dieline dimensions, material, pocket/notch diameter, hole, opacity, original file bytes, review ZIP, persistence/reload and Pen/Sleeve navigation; no horizontal overflow at 1440/1024/768/375.
- Same pinned Three.js 0.160.1 package substituted for blocked test-environment CDN. Guest mode tested; Google identity and fonts could not load from the network, so real login and complete production-network validation are not certified.
- The existing CI browser script now explicitly validates Step 01 masters, all four viewports, Dieline export, privacy overlap and waits for the 3D model before screenshots. Preserve all previous regression paths. Local execution of the expanded CI browser script passed with the same pinned local Three.js package. Visual review confirms desktop layout and non-overlapping privacy; fixed mobile navigation was observed crossing the fold on phones, so the Step 01 canvas height was reduced and controls given scroll clearance. Steps 2–4 retain V09 layout, not the new prototype design.
- Next: visual approval of Step 01, then Step 02 material panel, Step 03 artwork and Step 04 production export layouts. 3D PBR parity, camera/hardware performance, and actual production-device validation remain open. Do not merge or deploy until the owner approves.

