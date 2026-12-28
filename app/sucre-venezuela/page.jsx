'use client';

// app/sucre-venezuela/page.jsx — Sucre true-size world (Master World
// Venezuela+Guyana+Suriname+French Guiana, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { VESU_TRUE_SIZE } from '@/lib/sucre-venezuela/true-size';

export default function SucreVenezuelaPage() {
  return <TrueSizeProvincePage data={VESU_TRUE_SIZE} />;
}
