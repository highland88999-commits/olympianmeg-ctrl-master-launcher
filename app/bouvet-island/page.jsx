'use client';

// app/bouvet-island/page.jsx — Bouvet Island true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { NOBI_TRUE_SIZE } from '@/lib/bouvet-island/true-size';

export default function BouvetIslandPage() {
  return <TrueSizeProvincePage data={NOBI_TRUE_SIZE} />;
}
