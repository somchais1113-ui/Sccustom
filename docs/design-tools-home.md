# DHAS DESIGNPRO — Design Tools
Home is the default after guest entry or Google sign-in. Explicit, authenticated legacy routes are unchanged. Use Home in the rail or browser Back to return. Category/search and favorites are independent; favorites and grid/list preference are stored locally. Four existing Barcodezy tools link to their established same-tab URLs, not a duplicated implementation.

Original eight illustrations are stored without modification in assets/design-tools/ (customize, carton, barcode, template, sticker, converter, qr, image).

QR Studio uses a locally vendored QR encoder, byte mode with UTF-8 ECI for non-ASCII, configurable error correction and high-contrast colors, four-module quiet zone, SVG and integer-module PNG export. The chosen PNG dimension is approximate to avoid partial pixels. Scan-test the actual file before printing.

Image Studio uses connected-color flood fill (pick a background region on the original) and browser canvas. It is designed for plain backgrounds, not AI segmentation of complex photos. The original remains unchanged. Brightness, contrast, sharpening, 1–3× interpolation and transparent PNG export are supported. Upscaling does not create missing details. Limits: 25 MB source file, 16 megapixels and 8192 pixels per side for source/output; PNG/JPEG/WebP. No remote image or QR processing service.

Before release: run npm run check and npm test, then manually check desktop/mobile light/dark, scan QR outputs on a phone, and verify alpha edges on typical product photos.
