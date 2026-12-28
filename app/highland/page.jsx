'use client';

// app/highland/page.jsx — Highland true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBH10_TRUE_SIZE } from '@/lib/highland/true-size';

export default function HighlandPage() {
  return <TrueSizeProvincePage data={GBH10_TRUE_SIZE} />;
}
