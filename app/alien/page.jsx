'use client';

// app/alien/page.jsx — ALIEN: one shift in the hive's house.
// Contracts Stalker / Siege / Rescue; tracker, torch, flares, welds;
// the queen and her egg-sac; a resin portal to the crossover.

import GameShell from '@/components/alien-predator/GameShell';
import AlienScene from '@/components/alien-predator/AlienScene';
import {
  ALIEN_BASE, ALIEN_PORTAL, alienFire, alienFlare, alienInteract,
  alienMedkit, alienSealVent, alienSnapshot, createAlienRun,
} from '@/lib/alien-predator/alien-logic';

const ACTIONS = [
  { key: 'e', label: 'WORK', aria: 'Work the objective', art: '/textures/alien-predator/orb-alien-tracker.webp', run: (g) => alienInteract(g) },
  { key: 'f', label: 'FIRE', aria: 'Fire', run: (g) => alienFire(g) },
  { key: 'q', label: 'FLARE', aria: 'Throw a flare', art: '/textures/alien-predator/orb-alien-flare.webp', run: (g) => alienFlare(g) },
  { key: 'r', label: 'WELD', aria: 'Weld a vent shut', art: '/textures/alien-predator/orb-alien-weld.webp', run: (g) => alienSealVent(g) },
  {
    key: 't', label: 'TORCH', aria: 'Toggle torch',
    active: (h) => h.torch,
    run: (g) => { g.torch = !g.torch; },
  },
  { key: 'h', label: 'MEDKIT', aria: 'Use a medkit', run: (g) => alienMedkit(g) },
];

const CHOICES = [
  {
    label: 'STALKER',
    aria: 'Stalker contract — one adult, ten minutes',
    create: () => { const g = createAlienRun({ contract: 'stalker' }); alienInteract(g); return g; },
  },
  {
    label: 'SIEGE',
    aria: 'Siege contract — hold against the swarm',
    create: () => { const g = createAlienRun({ contract: 'siege' }); alienInteract(g); return g; },
  },
  {
    label: 'RESCUE',
    aria: 'Rescue contract — cut the cocooned crew free',
    create: () => { const g = createAlienRun({ contract: 'rescue' }); alienInteract(g); return g; },
  },
];

export default function AlienPage() {
  return (
    <GameShell
      worldKey="alien"
      route="/alien"
      title="Alien"
      subtitle="One shift in the hive's house — work, listen, survive"
      accent="#7ac74f"
      background="#10181d"
      base={ALIEN_BASE}
      createGame={(incursion) => createAlienRun({ contract: 'stalker', incursion })}
      snapshotGame={alienSnapshot}
      Scene={AlienScene}
      actions={ACTIONS}
      choices={CHOICES}
      infoHint="E work · F fire · Q flare · R weld"
      panelArt={{
        briefing: '/textures/alien-predator/ap-ui-alien-banner.jpg',
        outcome: '/textures/alien-predator/ap-ui-results-panel.jpg',
        status: '/textures/alien-predator/ap-ui-motion-tracker-face.jpg',
        objective: '/textures/alien-predator/ap-ui-objective-panel.jpg',
        info: '/textures/alien-predator/ap-ui-alien-info-block.jpg',
      }}
      statusLines={(h) => [
        `Health ${h.health} · Ammo ${h.ammo} · Flares ${h.flares} · Medkits ${h.medkits}`,
        h.tracker
          ? (h.nearestRange != null
            ? `Tracker: ${h.nearestRange.toFixed(1)} m · ${h.contacts} contact${h.contacts === 1 ? '' : 's'}`
            : 'Tracker: no movement')
          : 'Tracker: not recovered',
        `Infestation ${h.infestation}% · Vents ${h.sealedVents} · Rescued ${h.rescued}`,
        `Kills ${h.kills} · Score ${h.score} · ${h.eggSac ? `Queen ${h.queenHealth}` : 'Egg-sac destroyed'}`,
        `Triangle kills — aliens ${h.factionKills.alien} · hunter ${h.factionKills.predator}`,
        h.incursionHealth != null
          ? `Hunter in the hive: ${h.incursionHealth} hp · ${h.incursionState}`
          : 'No hunter in the hive — portal could change that',
      ]}
      portal={{
        enabled: true,
        x: ALIEN_PORTAL.x,
        z: ALIEN_PORTAL.z,
        href: '/alien-predator',
        to: 'alien-predator',
        creature: (g) => {
          const alive = g.drones.find((d) => d.health > 0);
          return alive || (g.queen.health > 0 ? g.queen : null);
        },
      }}
      progressExtra={(g, h) => ({
        bestScore: h.score,
        rescued: h.rescued,
        contract: g.contract,
      })}
    />
  );
}
