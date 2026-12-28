'use client';

// app/saint-andrew-dominica/page.jsx — Saint Andrew true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { DMAN_TRUE_SIZE } from '@/lib/saint-andrew-dominica/true-size';

export default function SaintAndrewDominicaPage() {
  return <TrueSizeProvincePage data={DMAN_TRUE_SIZE} />;
}
