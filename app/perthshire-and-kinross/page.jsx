'use client';

// app/perthshire-and-kinross/page.jsx — Perth and Kinross true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBPAK_TRUE_SIZE } from '@/lib/perthshire-and-kinross/true-size';

export default function PerthshireAndKinrossPage() {
  return <TrueSizeProvincePage data={GBPAK_TRUE_SIZE} />;
}
