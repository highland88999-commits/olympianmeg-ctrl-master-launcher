'use client';

// app/midtjylland/page.jsx — Midtjylland true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { DKM_TRUE_SIZE } from '@/lib/midtjylland/true-size';

export default function MidtjyllandPage() {
  return <TrueSizeProvincePage data={DKM_TRUE_SIZE} />;
}
