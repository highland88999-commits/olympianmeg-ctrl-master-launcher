'use client';

// app/eysturoyar/page.jsx — Eysturoyar true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { FOE_TRUE_SIZE } from '@/lib/eysturoyar/true-size';

export default function EysturoyarPage() {
  return <TrueSizeProvincePage data={FOE_TRUE_SIZE} />;
}
