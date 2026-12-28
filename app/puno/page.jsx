'use client';

// app/puno/page.jsx — Puno true-size world (Master World
// Peru+Bolivia, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { PEPUN_TRUE_SIZE } from '@/lib/puno/true-size';

export default function PunoPage() {
  return <TrueSizeProvincePage data={PEPUN_TRUE_SIZE} />;
}
