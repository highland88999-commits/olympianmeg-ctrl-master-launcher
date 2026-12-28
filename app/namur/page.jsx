'use client';

// app/namur/page.jsx — Namur true-size world (Master World
// Europe DE+Benelux, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BEN_TRUE_SIZE } from '@/lib/namur/true-size';

export default function NamurPage() {
  return <TrueSizeProvincePage data={BEN_TRUE_SIZE} />;
}
