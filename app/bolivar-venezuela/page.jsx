'use client';

// app/bolivar-venezuela/page.jsx — Bolívar true-size world (Master World
// Venezuela+Guyana+Suriname+French Guiana, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { VEBO_TRUE_SIZE } from '@/lib/bolivar-venezuela/true-size';

export default function BolivarVenezuelaPage() {
  return <TrueSizeProvincePage data={VEBO_TRUE_SIZE} />;
}
