'use client';

// app/limavady/page.jsx — Limavady true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBL8_TRUE_SIZE } from '@/lib/limavady/true-size';

export default function LimavadyPage() {
  return <TrueSizeProvincePage data={GBL8_TRUE_SIZE} />;
}
