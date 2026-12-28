'use client';

// app/thurrock/page.jsx — Thurrock true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBT2_TRUE_SIZE } from '@/lib/thurrock/true-size';

export default function ThurrockPage() {
  return <TrueSizeProvincePage data={GBT2_TRUE_SIZE} />;
}
