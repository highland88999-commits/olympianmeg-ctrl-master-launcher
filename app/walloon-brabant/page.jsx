'use client';

// app/walloon-brabant/page.jsx — Walloon Brabant true-size world (Master World
// Europe DE+Benelux, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BEWB_TRUE_SIZE } from '@/lib/walloon-brabant/true-size';

export default function WalloonBrabantPage() {
  return <TrueSizeProvincePage data={BEWB_TRUE_SIZE} />;
}
