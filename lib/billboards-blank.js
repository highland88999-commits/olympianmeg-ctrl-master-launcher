// lib/billboards-blank.js
// BILLBOARDS_BLANK — the master switch for the hub tower faces +
// street monuments. When true every billboard face renders pure
// black (#000000) — no canvas art, no video. When false the faces
// show whatever the manifest carries (see lib/billboards/overrides.js).
//
// History:
// - Nov 26, 2026 (stopgap): flag ON while the hub crash was fixed;
//   the crash was fixed by the shared canvas-face cache
//   (lib/billboard-face-cache.js + usePanelFaceTexture in
//   components/GodTower.jsx), the flag went OFF and the boards came back.
// - Dec 8, 2026 (Merlin: "Just remove all ads and put them in a bucket
//   and render the screens all black"): flag back ON, blank face pure
//   black (#000000) instead of the dark-navy fallback (#0a0f1e).
//   The ads are archived, not deleted: ~/workspace/billboards-remove/
//   archive/ holds the live manifest (44 boards) + all three creatives
//   (mhi-moto-division.mp4, house-ad-space.mp4, muse-referral.webp)
//   with md5s + a README (how to bring them back). The Stake placement
//   is Merlin's own affiliate link (lib/partners.js STAKE_SLOT), defined
//   in code — it was never a manifest entry and is preserved in the
//   archive README, not deleted.
// - Dec 9, 2026: Merlin ordered the Christmas Coca-Cola banner onto
//   the billboards — the manifest carries exactly that one house banner
//   on all 96 boards (1264x2733, /textures/hub/tower/
//   christmas-coca-cola-banner.jpg). Dec 9 ~17:44 Merlin ordered the
//   boards back on ("Switch the boards back on"): the flag goes OFF
//   and the banner shows on every tower face. The old ads stay
//   archived; only the banner shows.
// - To blank the boards again: set BILLBOARDS_BLANK to true and push.
//
// What the flag suppresses while true:
// - GodTower.jsx: the per-panel 1264x2733 canvas faces
//   (usePanelFaceTexture), the per-panel video records
//   (usePanelVideoState), the hub preload
//   (preloadHubPanelVideos), and the number badges on the faces.
// - components/argo/BillboardMonument.jsx: the 3200x1800 canvas
//   and the video creative on the street monuments.
// What stays either way: the panel geometry (backing boxes, border
// rims, god names), the face click (still opens the slot's link /
// inquiry mail), the shared border textures (10 tiny 128x160
// canvases), and the single shared adTex JPEG load in
// TextureProvider.
export const BILLBOARDS_BLANK = false;
