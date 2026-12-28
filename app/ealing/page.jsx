'use client';

// app/ealing/page.jsx — Ealing true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBE_TRUE_SIZE } from '@/lib/ealing/true-size';

export default function EalingPage() {
  return <TrueSizeProvincePage data={GBE_TRUE_SIZE} />;
}
