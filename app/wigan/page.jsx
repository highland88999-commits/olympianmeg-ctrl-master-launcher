'use client';

// app/wigan/page.jsx — Wigan true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBW7_TRUE_SIZE } from '@/lib/wigan/true-size';

export default function WiganPage() {
  return <TrueSizeProvincePage data={GBW7_TRUE_SIZE} />;
}
