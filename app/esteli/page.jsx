'use client';

// app/esteli/page.jsx — Estelí true-size world (Master World
// Nicaragua+Costa Rica+Panama, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { NIES_TRUE_SIZE } from '@/lib/esteli/true-size';

export default function EsteliPage() {
  return <TrueSizeProvincePage data={NIES_TRUE_SIZE} />;
}
