'use client';

// app/anse-la-raye/page.jsx — Anse-la-Raye true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { LCALR_TRUE_SIZE } from '@/lib/anse-la-raye/true-size';

export default function AnseLaRayePage() {
  return <TrueSizeProvincePage data={LCALR_TRUE_SIZE} />;
}
