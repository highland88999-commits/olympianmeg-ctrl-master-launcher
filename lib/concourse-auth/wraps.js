// Concourse auth-portal graphic wraps — art drops in at planned
// paths, procedural fallback (base/accent/pattern) renders until
// then. The portal poster must pass for a portal-video frame:
// glowing arch, swirling light, no text baked in.
export const AUTH_PORTAL_WRAPS = [
  { id: 'portal-poster', surface: 'Sign-in portal face poster (passes for a portal video frame)', planned_path: 'public/textures/concourse-auth-portal/portal-poster.jpg', fallback_base: '#0a0618', fallback_accent: '#ffd97a', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Glowing golden portal arch of swirling cyan and gold light on deep navy-black, a bright doorway of light at centre, cinematic portal video frame, square, no text' },
  { id: 'portal-arch', surface: 'Portal arch ring overlay', planned_path: 'public/textures/concourse-auth-portal/portal-arch.png', fallback_base: '#0a0618', fallback_accent: '#fbbf24', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Ornate glowing gold portal arch ring with cyan rune-light accents on transparent dark, centred circle, no text' },
  { id: 'letter-wrap', surface: 'Sign In / Account title letter wrap', planned_path: 'public/textures/concourse-auth-portal/letter-wrap.jpg', fallback_base: '#0a1428', fallback_accent: '#ffd97a', fallback_pattern: 'stripes', size: '1024x1024', prompt: 'Flowing gold and cyan light on deep navy, bright even fill for title letters, seamless tile, no text' },
  { id: 'sign-in-plate', surface: 'Sign-in panel plate', planned_path: 'public/textures/concourse-auth-portal/sign-in-plate.jpg', fallback_base: '#070a18', fallback_accent: '#22d3ee', fallback_pattern: 'panels', size: '1200x1200', prompt: 'Dark glass doorway hall with a glowing cyan-gold arch far behind, calm opaque centre for a form, no text' },
  { id: 'account-plate', surface: 'Signed-in account plate', planned_path: 'public/textures/concourse-auth-portal/account-plate.jpg', fallback_base: '#0a1206', fallback_accent: '#34d399', fallback_pattern: 'panels', size: '1200x800', prompt: 'Warm emerald and gold night plaza with one glowing companion orb, opaque quiet behind a name, seamless tile, no text' },
  { id: 'google-orb', surface: 'Continue with Google orb medallion', planned_path: 'public/textures/concourse-auth-portal/google-orb.jpg', fallback_base: '#081018', fallback_accent: '#38bdf8', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a bright four-colour light swirl on dark glass, centred bold simple, no text no logo' },
  { id: 'sign-in-orb', surface: 'Sign in orb medallion', planned_path: 'public/textures/concourse-auth-portal/sign-in-orb.jpg', fallback_base: '#081018', fallback_accent: '#ffd97a', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a glowing gold keyhole of light inside a portal ring on dark glass, centred, no text' },
  { id: 'sign-out-orb', surface: 'Sign out orb medallion', planned_path: 'public/textures/concourse-auth-portal/sign-out-orb.jpg', fallback_base: '#160a0a', fallback_accent: '#f87171', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a dimming ember portal ring and a soft exit glow on dark glass, centred, no text' },
  { id: 'profile-orb', surface: 'My profile orb medallion', planned_path: 'public/textures/concourse-auth-portal/profile-orb.jpg', fallback_base: '#0b1020', fallback_accent: '#a78bfa', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a glowing violet avatar silhouette orb on dark glass, centred bold simple, no text' },
  { id: 'switch-orb', surface: 'Switch account orb medallion', planned_path: 'public/textures/concourse-auth-portal/switch-orb.jpg', fallback_base: '#12081a', fallback_accent: '#fb7185', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with two glowing orbs swapping places in a ring of rose light on dark glass, centred, no text' },
];
export function authWrapStyle(id) {
  const w = AUTH_PORTAL_WRAPS.find((x) => x.id === id) || AUTH_PORTAL_WRAPS[0];
  return { background: `linear-gradient(160deg, ${w.fallback_accent}26, transparent 55%), ${w.fallback_base}` };
}
export function authWrapAccent(id) {
  const w = AUTH_PORTAL_WRAPS.find((x) => x.id === id) || AUTH_PORTAL_WRAPS[0];
  return w.fallback_accent;
}
