'use client';

// app/granma/page.jsx — Granma true-size world (Master World
// Caribbean batch 1, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { CUGR_TRUE_SIZE } from '@/lib/granma/true-size';

export default function GranmaPage() {
  return <TrueSizeProvincePage data={CUGR_TRUE_SIZE} />;
}
