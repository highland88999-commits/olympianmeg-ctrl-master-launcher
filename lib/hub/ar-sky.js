// lib/hub/ar-sky.js — AR hub in the sky (Merlin, Dec 20 2026).
// Scan QR -> camera -> look at the sky -> the hub ring hangs there,
// same functions as the phone hub. Pure model: destinations, sky
// anchoring math, guidance. Honest: iOS Safari has no WebXR, so the
// ring is anchored by device orientation + parallax, not SLAM-pinned
// to a physical point; WebXR is used only to report availability.

export const AR_HUB_URL = 'https://olympusverse.com/hub/ar';

// Ring of 12, same destinations the hub reaches. Centre = Concourse.
export const SKY_RING = [
  { id: 'earth-2', label: 'Earth 2', href: '/earth-2', hue: '#7ee787' },
  { id: 'mars-2', label: 'Mars 2', href: '/mars-2', hue: '#ff8a5c' },
  { id: 'blade-runner', label: 'Blade Runner', href: '/blade-runner', hue: '#22d3ee' },
  { id: 'middle-earth', label: 'Middle-earth', href: '/middle-earth', hue: '#a3e635' },
  { id: 'hamunaptra', label: 'Hamunaptra', href: '/hamunaptra', hue: '#fbbf24' },
  { id: 'excalibur', label: 'Excalibur', href: '/excalibur', hue: '#e2e8f0' },
  { id: 'skyscraper', label: 'Skyscraper', href: '/skyscraper', hue: '#67e8f9' },
  { id: 'agora', label: 'Agora', href: '/agora', hue: '#f0abfc' },
  { id: 'music', label: 'Music', href: '/music', hue: '#fb7185' },
  { id: 'store', label: 'Store', href: '/store', hue: '#facc15' },
  { id: 'wallet', label: 'Wallet', href: '/wallet', hue: '#c9a227' },
  { id: 'profile', label: 'Profile', href: '/profile', hue: '#93c5fd' },
];
export const SKY_CENTRE = { id: 'concourse', label: 'Concourse', href: '/?concourse=1', hue: '#c9a227' };

// beta: 90 = phone upright facing horizon, 0 = flat face-up (sky),
// 180 = flat face-down. Sky-ness 0..1 as you tilt up past horizon.
export function skyAmount(beta) {
  if (beta == null || Number.isNaN(beta)) return 0;
  const up = (90 - Math.abs(beta)) / 90; // 1 flat face-up, 0 upright
  return Math.max(0, Math.min(1, up));
}
export function skyGuidance(beta, anchored) {
  if (beta == null) return 'Drag to look around, or allow motion so the hub follows your phone.';
  const s = skyAmount(beta);
  if (s < 0.25) return 'Look up — point your phone at the sky and the hub will hang there.';
  if (s < 0.55) return 'Higher… the ring is rising into the sky.';
  return anchored ? 'The hub is in the sky. Tap any orb — it works like the phone hub.'
    : 'Sky found. Tap ANCHOR to hang the hub here.';
}
// Parallax offset (px) for the ring from orientation deltas vs anchor.
// Yaw wraps; pitch from beta. Clamped so orbs stay reachable/tappable.
export function ringOffset(anchor, now, pxPerDeg = 4, max = 90) {
  if (!anchor || !now || now.alpha == null) return { x: 0, y: 0 };
  let dYaw = now.alpha - anchor.alpha;
  if (dYaw > 180) dYaw -= 360; if (dYaw < -180) dYaw += 360;
  const dPitch = (now.beta ?? 90) - (anchor.beta ?? 90);
  const clamp = (v) => Math.max(-max, Math.min(max, v));
  return { x: clamp(-dYaw * pxPerDeg), y: clamp(dPitch * pxPerDeg) };
}
// Ring scale grows as sky fills the view; never so big orbs overlap.
export function ringScale(beta) { return 0.82 + skyAmount(beta) * 0.18; }

// Round-4 wrap rows (procedural glow faces today).
export const AR_HUB_WRAP_ROWS = [
  { id: 'ar-hub-qr-panel', label: 'AR hub QR panel', size: '1024x1024' },
  { id: 'ar-hub-sky-ring', label: 'AR hub sky ring', size: '1024x1024' },
  { id: 'ar-hub-anchor-orb', label: 'AR anchor orb face', size: '1170x1170' },
  { id: 'ar-hub-recentre-orb', label: 'AR recentre orb face', size: '1170x1170' },
];
