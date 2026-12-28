'use client';

// app/central-ostrobothnia/page.jsx — Central Ostrobothnia true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { FICO_TRUE_SIZE } from '@/lib/central-ostrobothnia/true-size';

export default function CentralOstrobothniaPage() {
  return <TrueSizeProvincePage data={FICO_TRUE_SIZE} />;
}
