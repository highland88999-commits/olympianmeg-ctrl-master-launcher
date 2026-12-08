// lib/billboards-blank.js
// ALL ADS REMOVED (Merlin, Dec 8, 2026 — "Just remove all ads and put
// them in a bucket and render the screens all black"): every billboard
// face renders pure black — no canvas art, no video. Merlin suspected
// the billboard ads (videos/canvases) were choking the browser.
//
// The ads are archived, not deleted: ~/workspace/billboards-remove/
// archive/ holds the live manifest (44 boards) + all three creatives
// (mhi-moto-division.mp4, house-ad-space.mp4, muse-referral.webp) with
// md5s + a README (how to bring them back). The Stake placement is
// Merlin's own affiliate link (lib/partners.js STAKE_SLOT), defined in
// code — it was never a manifest entry and is preserved in the archive
// README, not deleted.
//
// History: STOPGAP (Nov 26, 2026 — "set all the billboards to blank
// screen") blanked the faces while the hub crash was fixed; the crash
// was fixed by the shared canvas-face cache (lib/billboard-face-cache.js
// + usePanelFaceTexture in components/GodTower.jsx): 249 per-panel
// canvases collapsed to 6 shared textures (~2,056 MB worst case ->
// 49.55 MB), the flag went OFF and the boards came back. Dec 8 the flag
// goes back ON by Merlin's order, and the blank face is now pure black
// (#000000) instead of the dark-navy fallback (#0a0f1e) — see
// components/GodTower.jsx (blank branch) and components/argo/
// BillboardMonument.jsx (faceMat colour).
//
// To bring the ads back: restore the manifest + creatives from the
// archive, set BILLBOARDS_BLANK to false, push. The round-1 deferral
// latch (releasePanelVideoLoad in components/GodTower.jsx) stays in
// the tree and still gates video content on textures + first frame +
// intro rotation ended.
//
// What the flag suppresses while true:
// - GodTower.jsx: the per-panel 1264x700 canvas faces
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
export const BILLBOARDS_BLANK = true;
