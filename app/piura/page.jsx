'use client';

// app/piura/page.jsx — Piura true-size world (Master World
// Peru+Bolivia, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { PEPIU_TRUE_SIZE } from '@/lib/piura/true-size';

export default function PiuraPage() {
  return <TrueSizeProvincePage data={PEPIU_TRUE_SIZE} />;
}
