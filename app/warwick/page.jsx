'use client';

// app/warwick/page.jsx — Warwick true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BMW_TRUE_SIZE } from '@/lib/warwick/true-size';

export default function WarwickPage() {
  return <TrueSizeProvincePage data={BMW_TRUE_SIZE} />;
}
