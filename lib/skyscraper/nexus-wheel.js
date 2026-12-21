// Nexus wheel curation (Merlin, Dec 20 2026): the Hub plus the most
// predominant applications, half of them paid ones, Devan's Trifold
// news included, Auction House stays. Paid/free and the exact price
// or checkout status ride on every disc — never a bare "PAID".
export const NEXUS_WHEEL = [
  { name: 'Hub', route: '/hub', paid: false, price: 'FREE', icon: '🌌', accent: '#ffd700' },
  { name: 'Trifold News', route: '/trifold', paid: true, price: '$5.99/mo · 3 mo free', icon: '📰', accent: '#f5c542' },
  { name: 'Store', route: '/store', paid: true, price: 'PAID · checkout after ID + Stripe', icon: '🛍️', accent: '#ff9f43' },
  { name: 'Wallet', route: '/wallet', paid: false, price: 'FREE', icon: '👛', accent: '#7bed9f' },
  { name: 'Agora', route: '/agora', paid: false, price: 'FREE', icon: '🏛️', accent: '#70a1ff' },
  { name: 'Music', route: '/music', paid: false, price: 'FREE', icon: '🎵', accent: '#eccc68' },
  { name: 'Alexandria', route: '/alexandria', paid: true, price: 'PAID · books, authors keep 97%', icon: '📚', accent: '#ffa502' },
  { name: 'Persymphony', route: '/persymphony', paid: true, price: 'PAID · artist sets price, demo free', icon: '🎭', accent: '#ff6b81' },
  { name: 'Housing', route: '/housing', paid: false, price: 'FREE', icon: '🏠', accent: '#2ed573' },
  { name: 'Auction House', route: '/auction-house', paid: true, price: 'PAID · bid or buy now', icon: '⚖️', accent: '#eccc68' },
  { name: 'Oracle', route: '/oracle', paid: true, price: 'PAID · you set the bounty', icon: '🔮', accent: '#a55eea' },
  { name: 'World Builder', route: '/world-engine', paid: false, price: 'FREE · AI credits optional', icon: '🌍', accent: '#1e90ff' },
];

// Layout law for a 390px phone: 12 discs of 62px on a 132px radius.
// Adjacent disc centres sit 2*132*sin(15°) = 68px apart, so 62px
// discs never touch; labels live beneath each disc, counter-rotated,
// full name wrapped — never ellipsised. The open wheel centres on
// screen above the joystick band, clear of OFF/FREE orbs.
export const WHEEL_LAYOUT = { disc: 62, radius: 132, labelWidth: 92 };
export function wheelPoint(i, count = NEXUS_WHEEL.length, rotation = 0) {
  const angle = (i / count) * Math.PI * 2 - Math.PI / 2 + rotation;
  return { x: Math.cos(angle) * WHEEL_LAYOUT.radius, y: Math.sin(angle) * WHEEL_LAYOUT.radius, angle };
}
export function adjacentGap(count = NEXUS_WHEEL.length) {
  return 2 * WHEEL_LAYOUT.radius * Math.sin(Math.PI / count) - WHEEL_LAYOUT.disc;
}
