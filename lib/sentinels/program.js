// lib/sentinels/program.js — the Sentinels program data.
//
// The Sentinels are the watch of the Blade Runner world (Merlin, Dec 6 2026):
// the order that keeps watch over the cities and the wasteland between them.
// Styled after the graphic he sent: a black circle, a gold omega emblem,
// on red with stars.
//
// NAMING COLLISION — READ FIRST: "Sentinel" already means the ARES learning
// agent (detection + evidence logging) in lib/ares/agents.js +
// lib/ares/config.js (sentinelEnabled). This program is a different thing
// with the same name. Its code lives ONLY in lib/sentinels/ + app/sentinels/
// + components/sentinels/ and NEVER imports from lib/ares/ or touches
// app/ares/. tests/sentinels.test.mjs asserts that statically.
//
// The emblem is a MARK, not a wrap: it is shown whole (program page, hub
// entry, the Blade Runner world's gate) and never tiled, so the mirrored
// S+T wrap rule does not apply to it. The world engine reads it through
// texturePath('sentinels-emblem') — never a bare '/textures/...' string.
import { texturePath } from '../textures/catalog.js';

export const SENTINELS_EMBLEM_ID = 'sentinels-emblem';

export const SENTINELS_EMBLEM_PATH = texturePath(SENTINELS_EMBLEM_ID);

export const SENTINELS_GOLD = '#d4af37';
export const SENTINELS_RED = '#7f1d1d';
export const SENTINELS_BLACK = '#0a0a0a';

export const SENTINELS_PROGRAM = {
  id: 'sentinels',
  name: 'Sentinels',
  route: '/sentinels',
  emblemId: SENTINELS_EMBLEM_ID,
  emblemPath: SENTINELS_EMBLEM_PATH,
  // The order's role, in plain words.
  role: 'Watchers and gate-keepers of the Blade Runner world.',
  // The order's mission, in plain words.
  mission:
    'The Sentinels keep watch over the cities and the wasteland between them. ' +
    'They stand at the gates, walk the streets, and keep the lights on so ' +
    'travellers can find their way home through the rain.',
  oath:
    'We watch. We stand. We keep the lights on.',
};
