// lib/cloud-gaming/platforms.js — external cloud-gaming platforms ONLY.
// Olympus does not host or stream these games: every platform launches
// full-screen on its own site, signed in with the player's own account.
// No prices live here on purpose — prices change by country and over
// time, so every card says "check the site" instead of guessing.

export const DEVICES = [
  { id: 'phone', label: 'Phone' },
  { id: 'tablet', label: 'Tablet' },
  { id: 'computer', label: 'Computer' },
  { id: 'tv', label: 'TV' },
  { id: 'console', label: 'PlayStation console / Portal' },
];

// What the player already has. The finder matches these against each
// platform's `accepts` list.
export const SUBSCRIPTIONS = [
  { id: 'none', label: 'Nothing yet — show me free / cheapest starts' },
  { id: 'game-pass', label: 'Xbox Game Pass Ultimate' },
  { id: 'ps-plus', label: 'PlayStation Plus Premium' },
  { id: 'prime', label: 'Amazon Prime' },
  { id: 'own-pc-games', label: 'PC games I already own (Steam / Epic etc.)' },
];

export const PLATFORMS = [
  {
    id: 'xbox-cloud',
    name: 'Xbox Cloud Gaming',
    url: 'https://www.xbox.com/play',
    tagline: 'Streams Xbox games · needs Game Pass Ultimate',
    model: 'Included library',
    accepts: ['game-pass'],
    freeStart: false,
    devices: ['phone', 'tablet', 'computer', 'tv'],
    games: ['Halo Infinite', 'Forza Horizon 5', 'Fortnite'],
    gradient: 'linear-gradient(135deg, #107c10, #052e05)',
    accent: '#7ed957',
    wrap: 'cg-xbox-card',
  },
  {
    id: 'geforce-now',
    name: 'NVIDIA GeForce NOW',
    url: 'https://play.geforcenow.com',
    tagline: 'Streams the PC games you own · free tier available',
    model: 'Bring your own games',
    accepts: ['own-pc-games', 'none'],
    freeStart: true,
    devices: ['phone', 'tablet', 'computer', 'tv'],
    games: ['Cyberpunk 2077', "Baldur's Gate 3", 'Fortnite'],
    gradient: 'linear-gradient(135deg, #76b900, #1a2e00)',
    accent: '#b8e62e',
    wrap: 'cg-geforce-card',
  },
  {
    id: 'luna',
    name: 'Amazon Luna',
    url: 'https://luna.amazon.com',
    tagline: 'Streams with Prime or Luna+',
    model: 'Included library',
    accepts: ['prime'],
    freeStart: false,
    devices: ['phone', 'tablet', 'computer', 'tv'],
    games: ['Fortnite', "Assassin's Creed", 'Jackbox Games'],
    gradient: 'linear-gradient(135deg, #4f46e5, #131044)',
    accent: '#a5b4fc',
    wrap: 'cg-luna-card',
  },
  {
    id: 'ps-plus',
    name: 'PlayStation Plus Premium',
    url: 'https://www.playstation.com',
    tagline: 'Cloud streaming on PS5 / PlayStation Portal with Premium — check the site for your country',
    model: 'Included library',
    accepts: ['ps-plus'],
    freeStart: false,
    devices: ['console'],
    games: ['PS5 catalog titles', 'Classics catalog'],
    gradient: 'linear-gradient(135deg, #0070d1, #04182e)',
    accent: '#6ec1ff',
    wrap: 'cg-psplus-card',
  },
  {
    id: 'boosteroid',
    name: 'Boosteroid',
    url: 'https://boosteroid.com',
    tagline: 'Streams PC games from your own library in the browser or app',
    model: 'Bring your own games',
    accepts: ['own-pc-games'],
    freeStart: false,
    devices: ['phone', 'tablet', 'computer', 'tv'],
    games: ['Your Steam library', 'Your Epic library'],
    gradient: 'linear-gradient(135deg, #b91c1c, #2a0505)',
    accent: '#fca5a5',
    wrap: 'cg-boosteroid-card',
  },
];

export const PRICE_NOTE = 'Check the site for the current price in your country';

// ── Finder ────────────────────────────────────────────────────────────────
// criteria: { subscription, device, game } — every field optional.
// Returns every platform scored + sorted, each with plain-English reasons.
// A platform that cannot run on the chosen device is kept in the list but
// sunk to the bottom with the reason said out loud (never silently hidden).
export function rankPlatforms(criteria = {}, platforms = PLATFORMS) {
  const { subscription = '', device = '', game = '' } = criteria;
  const needle = String(game).trim().toLowerCase();
  const scored = platforms.map((p) => {
    let score = 0;
    const reasons = [];
    if (subscription) {
      if (p.accepts.includes(subscription)) {
        score += 40;
        reasons.push(
          subscription === 'none'
            ? 'Has a free way to start'
            : 'Works with what you already have',
        );
      } else if (subscription === 'none' && !p.freeStart) {
        reasons.push('No free tier listed — check the site');
      }
    }
    if (device) {
      if (p.devices.includes(device)) {
        score += 30;
        const label = (DEVICES.find((d) => d.id === device) || {}).label || device;
        reasons.push(`Runs on your ${label.toLowerCase()}`);
      } else {
        score -= 100;
        reasons.push('Does not stream to that device');
      }
    }
    if (needle) {
      const hit = p.games.find((g) => g.toLowerCase().includes(needle));
      if (hit) {
        score += 30;
        reasons.push(`Lists ${hit}`);
      } else {
        reasons.push('That game is not in the examples here — check its full catalog');
      }
    }
    return { platform: p, score, reasons };
  });
  // Stable sort: score desc, original order breaks ties.
  return scored
    .map((row, i) => ({ ...row, i }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map(({ i, ...row }) => row);
}

// ── Connection speed test math (honest estimate) ─────────────────────────
// The page times a real download of an existing Olympus asset and a few
// small round-trips. These helpers only do arithmetic on those measured
// numbers — nothing here invents a speed.
export function mbpsFrom(bytes, elapsedMs) {
  if (!Number.isFinite(bytes) || !Number.isFinite(elapsedMs)) return null;
  if (bytes <= 0 || elapsedMs <= 0) return null;
  return (bytes * 8) / (elapsedMs / 1000) / 1e6;
}

export function median(values) {
  const nums = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (!nums.length) return null;
  const mid = Math.floor(nums.length / 2);
  return nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
}

// Rough guide only — each service sets its own requirements, so the page
// tells players to check the service too. Bands are deliberately plain.
export function speedVerdict(mbps) {
  if (!Number.isFinite(mbps) || mbps <= 0) {
    return { label: 'No result yet', detail: 'Run the test to measure your connection.' };
  }
  if (mbps < 10) {
    return {
      label: 'Likely to struggle',
      detail: 'Cloud games will probably stutter. Try closer to the router, or wired.',
    };
  }
  if (mbps < 25) {
    return {
      label: 'Should play, lower picture quality',
      detail: 'Expect a softer picture; fast games may feel the delay more.',
    };
  }
  if (mbps < 50) {
    return {
      label: 'Comfortable for most cloud games',
      detail: 'A solid connection for streaming at good quality.',
    };
  }
  return {
    label: 'Plenty fast',
    detail: 'Speed should not be the thing holding your picture back.',
  };
}

export function formatMbps(mbps) {
  if (!Number.isFinite(mbps)) return '—';
  return mbps >= 100 ? String(Math.round(mbps)) : mbps.toFixed(1);
}

// ── Controller pairing guide ──────────────────────────────────────────────
export const CONTROLLER_GUIDES = [
  {
    id: 'iphone',
    label: 'iPhone / iPad',
    steps: [
      'Put the controller in pairing mode: Xbox — hold the pairing button until the Xbox light flashes fast. PlayStation — hold PS + Create (Share) until the light bar flashes.',
      'On the iPhone/iPad open Settings → Bluetooth and make sure Bluetooth is on.',
      'Tap the controller name when it appears under Other Devices.',
      'Wait for “Connected”, then open the cloud service and sign in — the controller should just work in the game.',
    ],
  },
  {
    id: 'android',
    label: 'Android phone / tablet',
    steps: [
      'Put the controller in pairing mode: Xbox — hold the pairing button until the Xbox light flashes fast. PlayStation — hold PS + Create (Share) until the light bar flashes.',
      'Open Settings → Connected devices → Pair new device.',
      'Tap the controller name when it appears and confirm pairing.',
      'Open the cloud service and sign in — test the sticks on its menu before starting a game.',
    ],
  },
  {
    id: 'computer',
    label: 'Computer',
    steps: [
      'Easiest: plug the controller in with a USB cable — most services pick it up instantly.',
      'For Bluetooth: put the controller in pairing mode (Xbox pairing button, or PS + Create on PlayStation).',
      'Windows: Settings → Bluetooth & devices → Add device. Mac: System Settings → Bluetooth.',
      'Pick the controller, wait for “Connected”, then launch the service in your browser.',
    ],
  },
  {
    id: 'tv',
    label: 'TV',
    steps: [
      'Put the controller in pairing mode: Xbox — hold the pairing button until the light flashes fast. PlayStation — hold PS + Create (Share).',
      'On the TV open Settings → Bluetooth / Remotes & accessories (the wording varies by brand).',
      'Choose Add / Pair and select the controller.',
      'Open the cloud app or browser on the TV and sign in. If the TV has no Bluetooth, pair the controller to your phone instead and play there.',
    ],
  },
];
