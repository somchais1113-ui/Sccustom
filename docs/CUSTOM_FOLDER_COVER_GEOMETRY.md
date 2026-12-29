# Custom Folder Studio — Phase 01: Cover Geometry

Base: approved Reference Workspace V2 (PR #120). No layout/CSS changes.

- Millimetre geometry is shared across board dimensions, dieline and the 3D pose. The flat outside sequence is back / hinge / spine / hinge / front; inside is mirrored.
- Open = 0° closed, 180° flat. Each cover rotates around the end of its own hinge; a visible reference strip follows the fold bisector. Zero-width hinges do not create degenerate meshes.
- The reference exterior surfaces meet at the joint. Rounded corners are limited to free cover edges. Texture crops use the corresponding inside/outside regions, including the hinges.
- Board thickness = 2.5 mm and flexible strip thickness = 0.35 mm are visualization assumptions, not factory material specifications. Narrow-spine closed-clearance warning is a reference check, not a full collision solver or certified caliper. Zero-width hinge uses a reference miter on inner board edges (limited for very narrow spines); flexible-hinge internal solids may meet/intersect. Real bend radius, corner mitre and hardware clearance need physical specs.
- Dimension input rejects invalid/empty values and keeps the last valid value. Sync locks front/back, relocking uses the front dimension; unequal legacy drafts are preserved unlocked. Reference master names are restored or changed to Custom size. Dimension edits revoke verification without changing original artwork placement.
- Existing component payload, export behavior, and the approved workspace layout are retained. Component clearances, hardware placement, and automatic repositioning after a size change are separate work; review warnings remain necessary.

## Reference cases

| Master | Front / back | Spine | Hinge each | Board | Outside artwork |
| --- | --- | --- | --- | --- | --- |
| Portfolio | 231 / 231 | 19 | 2 | 485 × 310 | 491 × 316 |
| Binder | 246 / 246 | 35 | 6.5 | 540 × 320 | 546 × 326 |
| Lever Arch | 277 / 277 | 96 | 0 | 650 × 320 | 686 × 356 |

Tests cover asymmetric/custom maximum and minimum dimensions, joint continuity at eight opening angles, mirrored coordinates, export width, persistence and sync. Browser regression captures each reference master closed, partially open and flat, then exercises the original end-to-end flow. Do not release until browser QA completes and screenshots have been visually reviewed.
