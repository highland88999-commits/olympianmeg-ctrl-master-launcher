'use client';

// app/marowijne/page.jsx — Marowijne true-size world (Master World
// Venezuela+Guyana+Suriname+French Guiana, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { SRMA_TRUE_SIZE } from '@/lib/marowijne/true-size';

export default function MarowijnePage() {
  return <TrueSizeProvincePage data={SRMA_TRUE_SIZE} />;
}
