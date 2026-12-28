'use client';

// app/devonshire/page.jsx — Devonshire true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BMD_TRUE_SIZE } from '@/lib/devonshire/true-size';

export default function DevonshirePage() {
  return <TrueSizeProvincePage data={BMD_TRUE_SIZE} />;
}
