'use client';

// app/st-eustatius/page.jsx — Sint Eustatius true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BQSE_TRUE_SIZE } from '@/lib/st-eustatius/true-size';

export default function StEustatiusPage() {
  return <TrueSizeProvincePage data={BQSE_TRUE_SIZE} />;
}
