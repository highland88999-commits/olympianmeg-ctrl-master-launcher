'use client';

// app/francisco-morazan/page.jsx — Francisco Morazán true-size world (Master World
// Honduras+El Salvador, Dec 27 2026, all departments):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { HNFM_TRUE_SIZE } from '@/lib/francisco-morazan/true-size';

export default function FranciscoMorazanPage() {
  return <TrueSizeProvincePage data={HNFM_TRUE_SIZE} />;
}
