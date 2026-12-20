'use client';

// app/predator/page.jsx — PREDATOR: Hunt mode. You are the hunter.
// Study cloaked with thermal, mimic to isolate, three-dot fair
// warning, trophies or mercy, elder judgement at the ship.
// HUNTED choice: an alien incursion is present from the first
// second and hunts you — you are the prey.

import GameShell from '@/components/alien-predator/GameShell';
import PredatorScene from '@/components/alien-predator/PredatorScene';
import {
  PREDATOR_BASE, PREDATOR_PORTAL, createPredatorRun, predatorBlade,
  predatorCannon, predatorCloak, predatorInteract, predatorMimic,
  predatorScan, predatorSnapshot, predatorSpear,
} from '@/lib/alien-predator/predator-logic';

const ACTIONS = [
  { key: 'e', label: 'WORK', aria: 'Trophy, mercy, mark, or return to ship', run: (g) => predatorInteract(g) },
  {
    key: 't', label: 'THERMAL', aria: 'Toggle thermal vision and mark prey', art: '/textures/alien-predator/orb-predator-thermal.webp',
    active: (h) => h.thermal,
    run: (g) => predatorScan(g),
  },
  {
    key: 'c', label: 'CLOAK', aria: 'Toggle cloak', art: '/textures/alien-predator/orb-predator-cloak.webp',
    active: (h) => h.cloak,
    run: (g) => predatorCloak(g),
  },
  { key: 'q', label: 'MIMIC', aria: 'Mimic a voice to lure prey', run: (g) => predatorMimic(g) },
  { key: 'f', label: 'CANNON', aria: 'Shoulder cannon — three-dot warning', art: '/textures/alien-predator/orb-predator-cannon.webp', run: (g) => predatorCannon(g) },
  { key: 'r', label: 'BLADE', aria: 'Wrist blades', run: (g) => predatorBlade(g) },
  { key: 'g', label: 'SPEAR', aria: 'Throw spear', run: (g) => predatorSpear(g) },
];

const CHOICES = [
  {
    label: 'JUNGLE',
    aria: 'Jungle river valley hunt',
    create: () => { const g = createPredatorRun({ ground: 'jungle' }); predatorInteract(g); return g; },
  },
  {
    label: 'CITY',
    aria: 'Heatwave city hunt',
    create: () => { const g = createPredatorRun({ ground: 'city' }); predatorInteract(g); return g; },
  },
  {
    label: 'HUNTED',
    aria: 'Hunted — an alien is already here and you are the prey',
    // The incursion alien (same shape the portal crossing carries,
    // alien defaults: 100 hp, honour 0, infestation 0.6, aggro 0.25)
    // stalks the prey and you; cloak will not fool it.
    create: () => {
      const g = createPredatorRun({
        ground: 'jungle',
        incursion: { species: 'alien', health: 100, maxHealth: 100, honour: 0, infestation: 0.6, aggro: 0.25 },
      });
      predatorInteract(g);
      return g;
    },
  },
];

export default function PredatorPage() {
  return (
    <GameShell
      worldKey="predator"
      route="/predator"
      title="Predator"
      subtitle="Hunt with honour — or pick HUNTED and be the prey."
      accent="#c98a3a"
      background="#16241a"
      base={PREDATOR_BASE}
      createGame={(incursion) => createPredatorRun({ ground: 'jungle', incursion })}
      snapshotGame={predatorSnapshot}
      Scene={PredatorScene}
      actions={ACTIONS}
      choices={CHOICES}
      infoHint="T thermal · C cloak · Q mimic · F cannon"
      panelArt={{
        briefing: '/textures/alien-predator/ap-ui-predator-banner.jpg',
        outcome: '/textures/alien-predator/ap-ui-results-panel.jpg',
        status: '/textures/alien-predator/ap-ui-honour-trophy-panel.jpg',
        objective: '/textures/alien-predator/ap-ui-objective-panel.jpg',
        info: '/textures/alien-predator/ap-ui-predator-info-block.jpg',
      }}
      statusLines={(h) => [
        `Health ${h.health} · Cloak energy ${h.energy} · Honour ${h.honour}`,
        `Trophies ${h.trophies} · Mercies ${h.mercies} · Marked worthy ${h.markedWorthy}`,
        h.thermal ? `Thermal: ${h.heatContacts} heat signatures` : 'Thermal: off',
        `Prey alive ${h.preyAlive} · Marked ${h.marked} · Score ${h.score}`,
        h.warning != null ? `Three dots burning — ${h.warning.toFixed(1)}s` : 'Cannon ready',
        `Triangle kills — alien ${h.factionKills.alien} · you ${h.factionKills.predator}`,
        h.incursionHealth != null
          ? `Alien here: ${h.incursionHealth} hp · no heat signature`
          : 'No alien here — portal could change that',
      ]}
      overlay={(h) => (h.thermal ? {
        background: 'repeating-linear-gradient(0deg, rgba(20,40,120,0.20) 0 3px, rgba(255,90,40,0.10) 3px 6px)',
        backgroundImage: 'url(/textures/alien-predator/ap-predator-thermal-overlay.jpg), url(/textures/alien-predator/ap-ui-thermal-hud-face.jpg)',
        backgroundSize: 'cover', opacity: 0.34,
        mixBlendMode: 'screen',
      } : null)}
      portal={{
        enabled: true,
        x: PREDATOR_PORTAL.x,
        z: PREDATOR_PORTAL.z,
        href: '/alien-predator',
        to: 'alien-predator',
        creature: (g) => (g.incursion && g.incursion.health > 0 ? g.incursion : null),
      }}
      progressExtra={(g, h) => ({
        bestHonour: h.honour,
        trophies: h.trophies,
        ground: g.ground,
      })}
    />
  );
}
