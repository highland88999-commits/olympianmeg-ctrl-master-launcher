/**
 * lib/portal/arch-graphics.js
 *
 * ARCH -> GRAPHIC MAP for the hell-realms portal arches (Merlin,
 * 2026-11-15): every stone arch in every nether-realm plaza wears the
 * illustrated art of the place it leads to, on its doorway disc.
 *
 * Sibling of lib/portal/portal-graphics.js, NOT part of it: that
 * module keys REALMS (one graphic per realm, hung on portal cards),
 * this one keys ARCH DESTINATIONS (the 10 places the plaza arches
 * lead to — styx, cerberus, medusa, persephone, afterlife, erebus,
 * zeus-v-hades, nether-realm, sanctuary, ghost-rider) on a different
 * surface (the doorway disc inside the arch). One key space, one
 * surface each.
 *
 * Pure module except for the useArchTextures hook: no document/window
 * access at import time. Art lives under public/art/arches/ so it
 * ships with the build. Generated (media pipeline) — no Tripo, no
 * paid assets. No text, logos, watermarks, or faces in any image.
 *
 * Medusa reuses the EXISTING /art/portals/medusas-lair.jpg — no new
 * image, no duplicate bytes. Cerberus is a normal entry: the door
 * gets the hound's art like every other door.
 *
 * The art hangs on the doorway only, Swamp Run menu-dressing
 * standard: NO layout, label, action, order, or size change anywhere;
 * everything still works exactly as before.
 *
 * Ghost Rider (Dec 5–6, 2026): /hell gained a 10th arch destination,
 * 'ghost-rider' — 62 arch instances total. Its doorway art landed
 * Dec 6: the copper brushed-metal texture Merlin ordered, hanging on
 * the doorway like the other nine — and it MOVES UPWARDS (scroll up,
 * a living wrap like the other wraps: scrollGhostRiderArch advances
 * the texture offset, the same pure-function shape as scrollFire in
 * lib/textures/fire.js — offset.y falls, the Rider's own flames rise
 * at the same rate). The per-frame tick belongs in the scene's
 * useFrame (app/hell/world3d.js PortalArches — the only realm with a
 * Rider arch); until that one line lands the art hangs static. Until
 * the art landed, the arch kept its plain glow disc by design —
 * artForArch returns undefined for keys with no graphic, and a wrong
 * image on a doorway is worse than no image.
 */

import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { LAIR_GRAPHIC } from './portal-graphics.js';

export const ARCH_ART_BASE = '/art/arches';

/* One distinct graphic per arch destination (the 10 keys the 13
 * nether-realm PORTALS exports use — 62 arch instances total). */
export const ARCH_GRAPHICS = {
  styx: `${ARCH_ART_BASE}/styx.jpg`,
  cerberus: `${ARCH_ART_BASE}/cerberus.jpg`,
  // Medusa's lair: the existing lair graphic, reused — no new image.
  medusa: LAIR_GRAPHIC,
  persephone: `${ARCH_ART_BASE}/persephone.jpg`,
  afterlife: `${ARCH_ART_BASE}/afterlife.jpg`,
  erebus: `${ARCH_ART_BASE}/erebus.jpg`,
  'zeus-v-hades': `${ARCH_ART_BASE}/zeus-v-hades.jpg`,
  'nether-realm': `${ARCH_ART_BASE}/nether-realm.jpg`,
  sanctuary: `${ARCH_ART_BASE}/sanctuary.jpg`,
  'ghost-rider': `${ARCH_ART_BASE}/ghost-rider.jpg`,
};

/* What each graphic depicts (from ~/workspace/heaven-hell-purposes.md
 * "SHARED PORTAL-ARCH DESTINATIONS", the Hades entry in
 * PORTAL_DEPICTS, and app/sanctuary — the HESTIA therapy hub — for
 * Sanctuary; not invented). */
export const ARCH_DEPICTS = {
  styx: 'The Styx, the passage — Charon\'s ferry crossing the dark river, the fast-travel spine of the underworld',
  cerberus: 'Cerberus, the three-headed gate hound — the trial at Hades\' gates: feed each head to earn passage anywhere',
  medusa: 'Medusa\'s lair — the boss chamber: enter her lair, cut off her head, and take it as a reusable held weapon',
  persephone: 'Persephone\'s Hall — the seasonal audience: visit in her season and she grants the spring blessing',
  afterlife: 'The Afterlife — the gallery of the dead: painted scenes, each one a life that was lived',
  erebus: 'Erebus — the void universes: the dark between worlds, scout worlds you have not visited',
  'zeus-v-hades': 'Zeus v Hades — the race: the gods\' chariots, winning earns gold and the winner\'s blessing',
  'nether-realm': 'Hades — the palace plaza: the dark palace, the River Styx with its stone bridge, Cerberus at the gates',
  sanctuary: 'Sanctuary — the calm therapy hub: HESTIA\'s quiet chambers, a place to rest and heal between realms',
  // Ghost Rider — the copper doorway art (landed Dec 6, 2026); the
  // brief it was made to, kept so the depicts line still says what
  // the door shows.
  'ghost-rider': 'The Rider — the flaming rider on his burning bike, chain in hand, the Lake of Fire behind him',
};

/**
 * Graphic for an arch destination key. Unknown keys return undefined
 * — deliberately NO fallback to Hades: a wrong image on a doorway is
 * worse than a plain glow disc, and the arch simply keeps its disc
 * until a real graphic exists.
 */
export function artForArch(archKey) {
  return ARCH_GRAPHICS[archKey];
}

/** Rising scroll speed for the Rider's doorway copper, texture-offset
 * units per second — the Rider's own flames rise at the same rate
 * (lib/textures/fire.js FIRE_SCROLL_UP 0.15); the doorway copper
 * climbs with them. */
export const GHOST_RIDER_SCROLL_UP = 0.15;

// Animate the Rider's doorway art: scroll the copper UPWARD
// (offset.y falls — the mirror of the beacon's downward fall, the
// same direction as the fire helper's rising flames) at
// GHOST_RIDER_SCROLL_UP offset units per second. Pure function of
// (texture, dt), so it is testable (see tests/arch-graphics.test.mjs);
// the scene's useFrame owns the tick, like scrollFire / scrollLava —
// this module has no per-arch tick of its own. No-ops on a null
// texture (not yet loaded), so callers can run it every frame.
export function scrollGhostRiderArch(texture, dt) {
  if (!texture || !texture.offset) return;
  texture.offset.y =
    (((texture.offset.y - GHOST_RIDER_SCROLL_UP * dt) % 1) + 1) % 1;
}

/* Module-level cache: each destination texture loads once per session,
 * however many arches (up to 13 realms) ask for it. */
const textureCache = new Map();

function snapshotFor(keys) {
  const out = {};
  for (const k of keys) {
    const tex = textureCache.get(ARCH_GRAPHICS[k]);
    if (tex) out[k] = tex;
  }
  return out;
}

/**
 * useArchTextures(keys) — house TextureLoader pattern (HomeScene
 * Mars, ex-Medusa lair loader): load once, set state when ready —
 * before a texture loads the arch shows its plain glow disc.
 * The art is 3:2, the doorway is a circle: crop the centre square
 * (repeat.x 2/3, offset.x 1/6) so nothing is stretched.
 * The ghost-rider copper also scrolls upward (scrollGhostRiderArch);
 * its T axis wraps mirrored so the scroll has no seam — the other
 * doors keep the clamp, their art never scrolls.
 * Returns a key -> texture map ({} until the first texture lands;
 * keys with no graphic, or not yet loaded, are simply absent).
 */
export function useArchTextures(keys) {
  const keyList = Array.isArray(keys) ? keys : [];
  const cacheKey = keyList.join(',');
  const [textures, setTextures] = useState(() => snapshotFor(keyList));

  useEffect(() => {
    let live = true;
    const wanted = [...new Set(keyList.filter((k) => ARCH_GRAPHICS[k]))];
    const missing = wanted.filter((k) => !textureCache.has(ARCH_GRAPHICS[k]));
    if (missing.length === 0) {
      if (live) setTextures(snapshotFor(wanted));
      return undefined;
    }
    let remaining = missing.length;
    missing.forEach((k) => {
      new THREE.TextureLoader().load(ARCH_GRAPHICS[k], (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.repeat.set(2 / 3, 1);
        tex.offset.set(1 / 6, 0);
        // Ghost Rider only: the copper scrolls UPWARD, so its T axis
        // must wrap (MirroredRepeatWrapping, the standing wrap rule)
        // instead of clamping — otherwise the scroll would smear the
        // edge pixels across the doorway. The copper is abstract
        // brushed metal, so the mirror seam is invisible.
        if (k === 'ghost-rider') tex.wrapT = THREE.MirroredRepeatWrapping;
        textureCache.set(ARCH_GRAPHICS[k], tex);
        remaining -= 1;
        if (remaining === 0 && live) setTextures(snapshotFor(wanted));
      });
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  return textures;
}
