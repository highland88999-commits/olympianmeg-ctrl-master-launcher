'use client';

// app/northern-savonia/page.jsx — Northern Savonia true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { FINS_TRUE_SIZE } from '@/lib/northern-savonia/true-size';

export default function NorthernSavoniaPage() {
  return <TrueSizeProvincePage data={FINS_TRUE_SIZE} />;
}
