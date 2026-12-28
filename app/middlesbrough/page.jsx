'use client';

// app/middlesbrough/page.jsx — Middlesbrough true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBM6_TRUE_SIZE } from '@/lib/middlesbrough/true-size';

export default function MiddlesbroughPage() {
  return <TrueSizeProvincePage data={GBM6_TRUE_SIZE} />;
}
