'use client';

// app/rio-claro-mayaro/page.jsx — Rio Claro-Mayaro true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { TTMR_TRUE_SIZE } from '@/lib/rio-claro-mayaro/true-size';

export default function RioClaroMayaroPage() {
  return <TrueSizeProvincePage data={TTMR_TRUE_SIZE} />;
}
