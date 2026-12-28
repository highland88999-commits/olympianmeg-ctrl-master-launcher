'use client';

// app/galway-2/page.jsx — Galway true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { IEG2_TRUE_SIZE } from '@/lib/galway-2/true-size';

export default function Galway2Page() {
  return <TrueSizeProvincePage data={IEG2_TRUE_SIZE} />;
}
