// lib/ships/html-panel.js — shared helpers for the drei <Html> ship
// panels (Venus Port build panel, Venus Port inside panel, ShipConsole
// panel). Pure, headless-testable: no THREE import, no DOM, no React.
//
// Why: drei Html scales its element by distanceFactor * objectScale,
// and objectScale grows as the camera gets closer — so a fixed 300/320
// px div renders at thousands of px wide when the camera is close to
// the platform or the walker stands close to a console, overflowing
// the phone frame. The fix removes distanceFactor (scale 1, constant
// screen size), sizes the panel viewport-relative, and clamps the
// projected anchor position so the centred panel stays inside the
// frame even when the anchor is near a screen edge.

export const PANEL_MARGIN_PX = 8;
export const PANEL_FALLBACK_WIDTH = 320;
export const PANEL_FALLBACK_HEIGHT = 400;

export function clampPanelPosition(x, y, w, h, vw, vh, margin = PANEL_MARGIN_PX) {
  // x, y = centre of the panel in screen px; w, h = panel size px;
  // vw, vh = viewport size px. Returns [x, y] with the panel's edges
  // inside [margin, vw - margin] x [margin, vh - margin]. A panel
  // wider/taller than the viewport cannot fit, so it is centred.
  const halfW = w / 2;
  const halfH = h / 2;
  const minX = halfW + margin;
  const maxX = vw - halfW - margin;
  const minY = halfH + margin;
  const maxY = vh - halfH - margin;
  const cx = minX <= maxX ? Math.min(Math.max(x, minX), maxX) : vw / 2;
  const cy = minY <= maxY ? Math.min(Math.max(y, minY), maxY) : vh / 2;
  return [cx, cy];
}

export function panelFitStyle(maxWidthPx) {
  // Viewport-relative panel size: never wider than 92vw, never taller
  // than 88vh; a tall panel scrolls internally instead of overflowing
  // the frame. Buttons keep their size (readable/tappable).
  return {
    width: `min(${maxWidthPx}px, 92vw)`,
    maxHeight: 'min(560px, 88vh)',
    overflowY: 'auto',
    boxSizing: 'border-box',
  };
}

// Multiply a 4-vector by a 4x4 matrix in THREE's column-major layout
// (Matrix4.elements). Pure math — no THREE import needed.
function applyMatrix4(e, x, y, z, w) {
  return [
    e[0] * x + e[4] * y + e[8] * z + e[12] * w,
    e[1] * x + e[5] * y + e[9] * z + e[13] * w,
    e[2] * x + e[6] * y + e[10] * z + e[14] * w,
    e[3] * x + e[7] * y + e[11] * z + e[15] * w,
  ];
}

function projectAnchorToScreen(group, camera, size) {
  // Same math as drei's defaultCalculatePosition: anchor world position
  // (from the group matrix) -> project through the camera -> NDC -> px.
  const m = group.matrixWorld.elements;
  const view = applyMatrix4(camera.matrixWorldInverse.elements, m[12], m[13], m[14], 1);
  const clip = applyMatrix4(camera.projectionMatrix.elements, view[0], view[1], view[2], view[3]);
  if (!clip[3]) return [size.width / 2, size.height / 2];
  const invW = 1 / clip[3];
  const ndcX = clip[0] * invW;
  const ndcY = clip[1] * invW;
  const widthHalf = size.width / 2;
  const heightHalf = size.height / 2;
  return [ndcX * widthHalf + widthHalf, -(ndcY * heightHalf) + heightHalf];
}

export function makePanelCalculatePosition(panelRef, fallbackWidth = PANEL_FALLBACK_WIDTH, fallbackHeight = PANEL_FALLBACK_HEIGHT) {
  // Returns a drei calculatePosition(group, camera, size): projects the
  // anchor the same way drei's default does, then clamps the centred
  // panel inside the viewport. Panel size comes from the live div
  // (offsetWidth/offsetHeight) when available, else the fallback.
  return (group, camera, size) => {
    const [x, y] = projectAnchorToScreen(group, camera, size);
    const el = panelRef && panelRef.current;
    const w = el && el.offsetWidth ? el.offsetWidth : fallbackWidth;
    const h = el && el.offsetHeight ? el.offsetHeight : fallbackHeight;
    return clampPanelPosition(x, y, w, h, size.width, size.height);
  };
}
