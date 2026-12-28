'use client';

// app/the-farrington/page.jsx — The Farrington true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { AITF_TRUE_SIZE } from '@/lib/the-farrington/true-size';

export default function TheFarringtonPage() {
  return <TrueSizeProvincePage data={AITF_TRUE_SIZE} />;
}
