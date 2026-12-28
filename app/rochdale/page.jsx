'use client';

// app/rochdale/page.jsx — Rochdale true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBR4_TRUE_SIZE } from '@/lib/rochdale/true-size';

export default function RochdalePage() {
  return <TrueSizeProvincePage data={GBR4_TRUE_SIZE} />;
}
