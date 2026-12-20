// lib/billboards/wraps.js — Ad Spaces + Request a Billboard graphic
// wraps (Merlin, Dec 16 2026). Registry + plain fallback: every
// surface keeps its current procedural look first and the art drops
// in at public/textures/ad-spaces/ from the ONE Dec 16 evening
// bundle — a missing/failed load never leaves a hole (the scrim
// gradient alone still reads as the dark panel it replaces).
// Mirrored in every edge (the wrap rule); no magenta (magenta means
// "wrap me"), no text in the art — labels stay real DOM text.

const ROWS = [
  { id: 'ad-spaces-backdrop', surface: 'Ad Spaces manager page backdrop', file: 'ad-spaces-backdrop.jpg', note: 'Vast dark tower-city night, rows of blank glowing billboard frames receding into violet haze, cover fit, no text.' },
  { id: 'ad-spaces-header-banner', surface: 'Ad Spaces header banner', file: 'ad-spaces-header-banner.jpg', note: 'Golden marquee bulbs and dark bronze frame over deep violet-black, blank centre for the title, cover fit, no text.' },
  { id: 'ad-spaces-slip', surface: 'Fortune-cookie number slip (1-96)', file: 'ad-spaces-slip.jpg', note: 'Warm cream fortune-slip paper with faint gold filigree edges, light enough for dark numbers, mirrored tile, no text.' },
  { id: 'ad-spaces-panel', surface: 'Ad Spaces editor, queue and pricing panels', file: 'ad-spaces-panel.jpg', note: 'Dark violet-black panel stone with thin amber edge wear, mirrored tile, no text.' },
  { id: 'ad-spaces-pin-seal', surface: 'Ad Spaces locked + PIN screen', file: 'ad-spaces-pin-seal.jpg', note: 'Heavy bronze vault seal disc on black violet stone, radiant ring, blank centre, cover fit, no text.' },
  { id: 'request-billboard-backdrop', surface: 'Request a Billboard page backdrop', file: 'request-billboard-backdrop.jpg', note: 'Welcoming tower billboards at dusk, warm amber and sky-blue glow over a dark city, blank frames, cover fit, no text.' },
  { id: 'request-billboard-banner', surface: 'Request a Billboard header banner', file: 'request-billboard-banner.jpg', note: 'One grand blank billboard frame on a tower against dawn sky, gold trim, blank centre for the title, cover fit, no text.' },
  { id: 'request-billboard-panel', surface: 'Request form, request and subscription cards', file: 'request-billboard-panel.jpg', note: 'Deep navy panel with faint sky-blue edge light, mirrored tile, no text.' },
  { id: 'billboard-plan-rotating', surface: 'Rotating face-slot plan choice', file: 'billboard-plan-rotating.jpg', note: 'A ring of small blank glowing faces turning around a tower spire, amber light, cover fit, no text.' },
  { id: 'billboard-plan-solo', surface: 'Whole-billboard solo plan choice', file: 'billboard-plan-solo.jpg', note: 'One single huge blank glowing billboard face alone on a tower, gold light, cover fit, no text.' },
];

export const AD_SPACES_WRAPS = Object.freeze(ROWS.map((w) => Object.freeze({
  ...w, width: 1170, height: 1170, path: `/textures/ad-spaces/${w.file}`,
})));
const BY_ID = new Map(AD_SPACES_WRAPS.map((w) => [w.id, w]));
export function adSpacesWrap(id) { return BY_ID.get(id) || null; }

/**
 * Inline style dressing a surface with its wrap art under a
 * readability scrim. Art missing (bundle not returned yet) leaves
 * the scrim over the surface's own background — never a hole.
 * `scrim` overrides the default dark veil (the light fortune slip
 * passes a pale one).
 */
export function adSpacesWrapStyle(id, scrim) {
  const row = adSpacesWrap(id);
  if (!row) return {};
  const veil = scrim || 'linear-gradient(180deg, rgba(10,6,20,0.82) 0%, rgba(10,6,20,0.68) 50%, rgba(10,6,20,0.88) 100%)';
  return {
    backgroundImage: `${veil}, url(${row.path})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}

// Request a Billboard round (Merlin, Dec 19 2026): 12 new wraps at
// public/textures/request-billboard/, package in
// your_files/request-billboard-graphics. Same fallback rule.
const REQUEST_ROWS = [
  { id: 'rb-letter-wrap', surface: 'Request a Billboard title letter wrap', file: 'letter-wrap.jpg', width: 1024, height: 1024, note: 'Flowing gold and sky-blue light on deep navy, bright even fill for title letters, seamless tile, no text' },
  { id: 'rb-steps-plate', surface: 'How it works three steps plate', file: 'steps-plate.jpg', width: 1200, height: 1200, note: 'Three glowing billboard frames rising over a calm dark city toward dawn, quiet opaque centre, no text' },
  { id: 'rb-upload-orb', surface: 'Choose your picture or video orb face', file: 'upload-orb.jpg', width: 1024, height: 1024, note: 'One blank glowing billboard frame with a soft rising arrow of light, centred, dark navy, no text' },
  { id: 'rb-send-orb', surface: 'Send for review orb face', file: 'send-orb.jpg', width: 1024, height: 1024, note: 'A paper plane of green-gold light flying toward a glowing tower billboard, centred, dark navy, no text' },
  { id: 'rb-preview-frame', surface: 'Your ad preview billboard frame plate', file: 'preview-frame.jpg', width: 900, height: 1947, note: 'Grand blank billboard frame on a tower at dusk, gold trim, empty centre for the advertiser picture, no text' },
  { id: 'rb-wallet-plate', surface: 'Wallet credit load plate', file: 'wallet-plate.jpg', width: 1200, height: 1200, note: 'Warm amber vault glow behind stacked gold coins of light, dark bronze panel, quiet opaque centre, no text' },
  { id: 'rb-load-orb', surface: 'Load wallet orb face', file: 'load-orb.jpg', width: 1024, height: 1024, note: 'A golden coin of light dropping into a glowing wallet slot, centred, dark bronze, no text' },
  { id: 'rb-requests-plate', surface: 'My requests plate', file: 'requests-plate.jpg', width: 1200, height: 1200, note: 'Deep navy panel with a row of small blank glowing billboard frames, faint sky-blue edge light, seamless tile, no text' },
  { id: 'rb-subscriptions-plate', surface: 'My subscriptions plate', file: 'subscriptions-plate.jpg', width: 1200, height: 1200, note: 'Deep violet-navy panel, one steady glowing billboard face with a soft monthly moon arc, seamless tile, no text' },
  { id: 'rb-activate-orb', surface: 'Start my ad orb face', file: 'activate-orb.jpg', width: 1024, height: 1024, note: 'A billboard face lighting up green-gold at dawn on a tower, centred, dark navy, no text' },
  { id: 'rb-notice-plate', surface: 'Price change notice plate', file: 'notice-plate.jpg', width: 1200, height: 1200, note: 'Warm amber notice board glow on dark bronze, blank calm centre, thin gold border wear, no text' },
  { id: 'rb-field-plate', surface: 'Form field plate', file: 'field-plate.jpg', width: 1200, height: 1200, note: 'Very dark navy stone panel, faint blue edge light, seamless mirrored tile, quiet enough behind form fields, no text' },
];
export const REQUEST_BILLBOARD_WRAPS = Object.freeze(REQUEST_ROWS.map((w) => Object.freeze({
  ...w, path: `/textures/request-billboard/${w.file}`,
})));
const RB_BY_ID = new Map(REQUEST_BILLBOARD_WRAPS.map((w) => [w.id, w]));
export function requestBillboardWrap(id) { return RB_BY_ID.get(id) || adSpacesWrap(id); }
export function requestBillboardWrapStyle(id, scrim) {
  const row = requestBillboardWrap(id);
  if (!row) return {};
  const veil = scrim || 'linear-gradient(180deg, rgba(10,6,20,0.82) 0%, rgba(10,6,20,0.68) 50%, rgba(10,6,20,0.88) 100%)';
  return { backgroundImage: `${veil}, url(${row.path})`, backgroundSize: 'cover', backgroundPosition: 'center' };
}
