'use client';

// app/alien-predator/page.jsx — CROSSOVER: human caught between
// species in the shifting pyramid. Stop the conveyor, rescue hosts,
// earn the honour mark, decide the queen, escape by ice or rite door.

import GameShell from '@/components/alien-predator/GameShell';
import CrossoverScene from '@/components/alien-predator/CrossoverScene';
import {
  CROSSOVER_BASE, CROSSOVER_PORTALS, createCrossoverRun,
  crossoverFire, crossoverFlare, crossoverInteract, crossoverQueen,
  crossoverSnapshot,
} from '@/lib/alien-predator/crossover-logic';

const ACTIONS = [
  { key: 'e', label: 'WORK', aria: 'Rescue, conveyor, weapon, escape', art: '/textures/alien-predator/orb-crossover-mark.webp', run: (g) => crossoverInteract(g) },
  { key: 'f', label: 'FIRE', aria: 'Fire rifle', run: (g) => crossoverFire(g) },
  { key: 'q', label: 'FLARE', aria: 'Throw a flare', run: (g) => crossoverFlare(g) },
  { key: 'r', label: 'QUEEN', aria: 'Decide the queen — chain, then free', art: '/textures/alien-predator/orb-crossover-trophy.webp', run: (g) => crossoverQueen(g) },
  {
    key: 't', label: 'TORCH', aria: 'Toggle torch',
    active: (h) => h.torch !== false,
    run: (g) => { g.torch = !g.torch; },
  },
];

const CHOICES = [
  {
    label: 'DESCEND',
    aria: 'Descend into the shifting pyramid',
    create: () => { const g = createCrossoverRun({}); crossoverInteract(g); return g; },
  },
];

export default function AlienPredatorPage() {
  return (
    <GameShell
      worldKey="alien-predator"
      route="/alien-predator"
      title="Alien vs. Predator"
      subtitle="Caught between species in the shifting pyramid"
      accent="#9ad8e8"
      background="#141c24"
      base={CROSSOVER_BASE}
      createGame={(incursion) => createCrossoverRun({ incursion })}
      snapshotGame={crossoverSnapshot}
      Scene={CrossoverScene}
      actions={ACTIONS}
      choices={CHOICES}
      infoHint="E work · F fire · Q flare · R queen"
      panelArt={{
        briefing: '/textures/alien-predator/ap-ui-crossover-banner.jpg',
        outcome: '/textures/alien-predator/ap-ui-results-panel.jpg',
        status: '/textures/alien-predator/ap-ui-loading-art.jpg',
        objective: '/textures/alien-predator/ap-ui-objective-panel.jpg',
      }}
      statusLines={(h) => [
        `Health ${h.health} · Ammo ${h.ammo} · Flares ${h.flares}`,
        h.conveyorOn ? `Egg conveyor RUNNING · eggs ${h.eggsLaid}` : 'Egg conveyor stopped',
        `Hosts rescued ${h.rescued} · still held ${h.hostsLeft} · Queen ${h.queenState} (${h.queenHealth})`,
        h.alliance ? 'Honour mark earned — hunters are allies' : 'No honour mark — prey to both',
        `Shifts in ${h.shiftIn}s · Score ${h.score} · ${h.nearestRange != null ? `Tracker ${h.nearestRange.toFixed(1)} m` : 'Tracker quiet'}`,
        `Triangle kills — aliens ${h.factionKills.alien} · hunters ${h.factionKills.predator}`,
      ]}
      portal={[
        {
          enabled: true,
          x: CROSSOVER_PORTALS.alien.x,
          z: CROSSOVER_PORTALS.alien.z,
          href: CROSSOVER_PORTALS.alien.href,
          to: 'alien',
          creature: (g) => {
            const drone = g.drones.find((d) => d.health > 0);
            return drone || null;
          },
        },
        {
          enabled: true,
          x: CROSSOVER_PORTALS.predator.x,
          z: CROSSOVER_PORTALS.predator.z,
          href: CROSSOVER_PORTALS.predator.href,
          to: 'predator',
          creature: (g) => {
            const hunter = g.hunters.find((h) => h.health > 0);
            return hunter || null;
          },
        },
      ]}
      progressExtra={(g, h) => ({
        bestScore: h.score,
        rescued: h.rescued,
        alliance: h.alliance,
      })}
    />
  );
}
