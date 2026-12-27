'use client';

// app/suchitepequez/page.jsx — Suchitepéquez true-size world (Master World
// Guatemala all-22, Dec 27 2026, 22 of the 22 departments):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World Guatemala view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GTSU_TRUE_SIZE } from '@/lib/suchitepequez/true-size';

export default function SuchitepequezPage() {
  return <TrueSizeProvincePage data={GTSU_TRUE_SIZE} />;
}
