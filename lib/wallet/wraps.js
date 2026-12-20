// lib/wallet/wraps.js
// Wallet admin + how-it-works wrap registry (Merlin, Dec 19 2026).
// Art pending in mass-update round 2 (wallet-admin 10 +
// wallet-how-it-works 8); procedural opaque plates render until
// files land at public/textures/wallet/<file>.
export const WALLET_WRAPS = [
  'admin-hero.jpg','admin-queue-panel.jpg','admin-release-panel.jpg','admin-letter-wrap.jpg',
  'orb-release.webp','orb-approve.webp','orb-completed.webp','orb-fail.webp','orb-cancel.webp','orb-retry.webp',
  'how-hero.jpg','how-letter-wrap.jpg','how-step-earn.jpg','how-step-accumulate.jpg',
  'how-step-doomsday.jpg','how-step-withdraw.jpg','orb-wallet.webp','orb-profile.webp',
];
export function walletWrapStyle(file, overlay = 'linear-gradient(180deg, rgba(5,8,20,0.72), rgba(5,8,20,0.94))') {
  return {
    backgroundColor: '#0d1226',
    backgroundImage: `${overlay}, url(/textures/wallet/${file})`,
    backgroundSize: 'cover', backgroundPosition: 'center',
  };
}
