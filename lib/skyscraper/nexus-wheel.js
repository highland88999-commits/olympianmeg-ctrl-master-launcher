// Nexus wheel curation (Merlin, Dec 20 2026): the Hub plus the most
// predominant applications, half of them paid ones, Devan's Trifold
// news included, Auction House stays. Paid/free and the exact price
// or checkout status ride on every disc — never a bare "PAID".
export const NEXUS_WHEEL = [
  { name: 'Hub', route: '/hub', paid: false, price: 'FREE', icon: '🌌', accent: '#ffd700', wrap: 'hub-omega-portal' },
  { name: 'Trifold News', route: '/trifold', paid: true, price: '$5.99/mo · 3 mo free', icon: '📰', accent: '#f5c542', wrap: 'trifold-edition-cover' },
  { name: 'Store', route: '/store', paid: true, price: 'PAID · checkout after ID + Stripe', icon: '🛍️', accent: '#ff9f43', wrap: 'store-hero-plate' },
  { name: 'Wallet', route: '/wallet', paid: false, price: 'FREE', icon: '👛', accent: '#7bed9f', wrap: 'request-billboard-wallet-plate' },
  { name: 'Agora', route: '/agora', paid: false, price: 'FREE', icon: '🏛️', accent: '#70a1ff', wrap: 'agora-orbs' },
  { name: 'Music', route: '/music', paid: false, price: 'FREE', icon: '🎵', accent: '#eccc68', wrap: 'music-letter-wrap' },
  { name: 'Alexandria', route: '/alexandria', paid: true, price: 'PAID · books, authors keep 97%', icon: '📚', accent: '#ffa502', wrap: 'alexandria-orb' },
  { name: 'Persymphony', route: '/persymphony', paid: true, price: 'PAID · artist sets price, demo free', icon: '🎭', accent: '#ff6b81', wrap: 'persymphony-hero' },
  { name: 'Housing', route: '/housing', paid: false, price: 'FREE', icon: '🏠', accent: '#2ed573', wrap: 'housing-finder-hero' },
  { name: 'Auction House', route: '/auction-house', paid: true, price: 'PAID · bid or buy now', icon: '⚖️', accent: '#eccc68', wrap: 'auction-card' },
  { name: 'Oracle', route: '/oracle', paid: true, price: 'PAID · you set the bounty', icon: '🔮', accent: '#a55eea', wrap: 'oracle-hero-plate' },
  { name: 'World Builder', route: '/world-engine', paid: false, price: 'FREE · AI credits optional', icon: '🌍', accent: '#1e90ff', wrap: 'collage-latin-world' },
];

// Layout law for a 390px phone (redesigned Dec 20 night): 12
// discs of 58px on a 126px radius (adjacent centres 65px apart,
// never touch), each disc wearing its app's catalog graphic
// mirrored + glow, name inside the disc, price pill radially
// OUTSIDE at 172px (adjacent pill centres 89px apart, 82px
// pills never overlap). Full labels, never ellipsised.
export const WHEEL_LAYOUT = { disc: 58, radius: 126, labelWidth: 82, priceRadius: 172 };
export function wheelPoint(i, count = NEXUS_WHEEL.length, rotation = 0) {
  const angle = (i / count) * Math.PI * 2 - Math.PI / 2 + rotation;
  return { x: Math.cos(angle) * WHEEL_LAYOUT.radius, y: Math.sin(angle) * WHEEL_LAYOUT.radius, angle };
}
export function adjacentGap(count = NEXUS_WHEEL.length) {
  return 2 * WHEEL_LAYOUT.radius * Math.sin(Math.PI / count) - WHEEL_LAYOUT.disc;
}
