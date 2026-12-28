'use client';

// app/espirito-santo/page.jsx — Espírito Santo true-size world (Master World
// Brazil, Dec 27 2026, all states):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BRES_TRUE_SIZE } from '@/lib/espirito-santo/true-size';

export default function EspiritoSantoPage() {
  return <TrueSizeProvincePage data={BRES_TRUE_SIZE} />;
}
