'use client';

// app/noord-brabant/page.jsx — Noord-Brabant true-size world (Master World
// Europe DE+Benelux, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { NLNB_TRUE_SIZE } from '@/lib/noord-brabant/true-size';

export default function NoordBrabantPage() {
  return <TrueSizeProvincePage data={NLNB_TRUE_SIZE} />;
}
