'use client';

// app/friesland/page.jsx — Friesland true-size world (Master World
// Europe DE+Benelux, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { NLF2_TRUE_SIZE } from '@/lib/friesland/true-size';

export default function FrieslandPage() {
  return <TrueSizeProvincePage data={NLF2_TRUE_SIZE} />;
}
