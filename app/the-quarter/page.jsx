'use client';

// app/the-quarter/page.jsx — The Quarter true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { AITQ_TRUE_SIZE } from '@/lib/the-quarter/true-size';

export default function TheQuarterPage() {
  return <TrueSizeProvincePage data={AITQ_TRUE_SIZE} />;
}
