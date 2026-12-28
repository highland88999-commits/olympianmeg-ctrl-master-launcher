'use client';

// app/hovedstaden/page.jsx — Hovedstaden true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { DKH_TRUE_SIZE } from '@/lib/hovedstaden/true-size';

export default function HovedstadenPage() {
  return <TrueSizeProvincePage data={DKH_TRUE_SIZE} />;
}
