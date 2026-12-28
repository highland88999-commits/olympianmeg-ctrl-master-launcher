'use client';

// app/zulia/page.jsx — Zulia true-size world (Master World
// Venezuela+Guyana+Suriname+French Guiana, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { VEZU_TRUE_SIZE } from '@/lib/zulia/true-size';

export default function ZuliaPage() {
  return <TrueSizeProvincePage data={VEZU_TRUE_SIZE} />;
}
