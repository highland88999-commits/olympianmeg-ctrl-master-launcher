'use client';

// app/amazonas-venezuela/page.jsx — Amazonas true-size world (Master World
// Venezuela+Guyana+Suriname+French Guiana, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { VEAM_TRUE_SIZE } from '@/lib/amazonas-venezuela/true-size';

export default function AmazonasVenezuelaPage() {
  return <TrueSizeProvincePage data={VEAM_TRUE_SIZE} />;
}
