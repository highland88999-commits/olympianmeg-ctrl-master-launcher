'use client';

// app/sachsen-anhalt/page.jsx — Sachsen-Anhalt true-size world (Master World
// Europe DE+Benelux, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { DESA_TRUE_SIZE } from '@/lib/sachsen-anhalt/true-size';

export default function SachsenAnhaltPage() {
  return <TrueSizeProvincePage data={DESA_TRUE_SIZE} />;
}
