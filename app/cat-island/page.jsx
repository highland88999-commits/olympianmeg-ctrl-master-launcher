'use client';

// app/cat-island/page.jsx — Cat Island true-size world (Master World
// Caribbean batch 1, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BSCI_TRUE_SIZE } from '@/lib/cat-island/true-size';

export default function CatIslandPage() {
  return <TrueSizeProvincePage data={BSCI_TRUE_SIZE} />;
}
