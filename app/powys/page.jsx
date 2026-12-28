'use client';

// app/powys/page.jsx — Powys true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBP6_TRUE_SIZE } from '@/lib/powys/true-size';

export default function PowysPage() {
  return <TrueSizeProvincePage data={GBP6_TRUE_SIZE} />;
}
