# SCCUSTOM — UI/UX master guidance

Adapted for this existing print-artwork workspace from the UI UX Pro Max guidance supplied by the project owner. Preserve the current SCCUSTOM identity, approved layout, artwork data and production safeguards. Do not apply a generated theme wholesale.

## Design system

- Use the existing deep navy, orange accent, neutral panels and typography. Do not restore the orange underline below the header wordmark.
- Keep the actual artwork and print dimensions central; surrounding panels should support the user's task.
- Prefer existing components and CSS variables over new dependencies. Use consistent SVG icons with accessible names on icon-only controls.
- Make keyboard focus visible and keep actionable controls reachable. Use native inputs/buttons; ensure dialogs contain focus until dismissed and return focus to the opener.
- Prefer 44px touch targets for primary interactive controls; let translated text reflow naturally. Retain product codes, Pantone names, customer text, and mm values unchanged.
- Maintain current Thai default and supported language choices; new fixed text should have an English fallback where a localized string is unavailable.
- Respect reduced-motion preference; avoid decorative animation that delays work.
- Provide clear progress, success, and actionable persistent error states for async tasks. Prevent duplicate requests and permit retry. Never claim a browser download was saved to disk just because it was initiated.
- Do not weaken print preflight, approval, brand logo requirements or production export restrictions. Draft PNG/PDF remain review-only, not scale-accurate production files.

## QA for each UI change

1. Read the latest source and preserve existing behavior. Scope changes to verified problems.
2. Run syntax checks and regression tests.
3. Check desktop/tablet/mobile layouts, including 375, 768, 1024 and 1440 CSS px; verify text reflow and keyboard navigation.
4. Exercise the affected workflow including error and retry paths. Verify true file downloads in a browser when available.
5. Use a feature branch and pull request; merge only after required checks and release authorization.


## Artwork document master (customer supplied)

A4 portrait, separate outlined logo and title boxes, ruled Customer Name / Representative / P.O. / EXT. / Product / Size, Colour Process with ink swatches, deep red Actual Size band, then full-width horizontal product photos stacked vertically, one per selected colour. No quantity or order totals in artwork drafts or Customer Proof. Keep Production Specification separate. The PDF artwork reference uses physical mm at 100%; PNG is a raster reference, not a calibrated print. Do not use a card/grid dashboard layout in exported artwork documents.


### Gemini HTML master v2 (2026-12-10)
A4 portrait: 14 mm top margin, 15 mm side margins, 62 mm × 22 mm logo box, 4 mm header gap, Inter/Sarabun with system fallbacks, two columns (99 mm / 73 mm, 8 mm gap), 180 mm actual-size panel with 7 mm #9E1B24 band and 32 mm artwork body. Keep artwork centred at actual physical scale in PDF; no placeholder names, fixed artwork dimensions, quantities or order totals. Product name may span both columns to accommodate real long names. Preserve multiple ink groups, selected pen colours, and safety notes. PNG remains a raster review reference; Production Specification remains separate.
