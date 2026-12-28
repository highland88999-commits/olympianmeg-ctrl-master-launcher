'use client';

// app/bath-and-north-east-somerset/page.jsx — Bath and North East Somerset true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBBAN_TRUE_SIZE } from '@/lib/bath-and-north-east-somerset/true-size';

export default function BathAndNorthEastSomersetPage() {
  return <TrueSizeProvincePage data={GBBAN_TRUE_SIZE} />;
}
