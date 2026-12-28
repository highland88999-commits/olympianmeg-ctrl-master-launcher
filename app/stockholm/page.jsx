'use client';

// app/stockholm/page.jsx — Stockholm true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { SES2_TRUE_SIZE } from '@/lib/stockholm/true-size';

export default function StockholmPage() {
  return <TrueSizeProvincePage data={SES2_TRUE_SIZE} />;
}
