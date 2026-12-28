'use client';

// app/redcar-and-cleveland/page.jsx — Redcar and Cleveland true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBRAC_TRUE_SIZE } from '@/lib/redcar-and-cleveland/true-size';

export default function RedcarAndClevelandPage() {
  return <TrueSizeProvincePage data={GBRAC_TRUE_SIZE} />;
}
