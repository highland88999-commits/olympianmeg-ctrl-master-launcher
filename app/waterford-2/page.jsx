'use client';

// app/waterford-2/page.jsx — Waterford true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { IEW2_TRUE_SIZE } from '@/lib/waterford-2/true-size';

export default function Waterford2Page() {
  return <TrueSizeProvincePage data={IEW2_TRUE_SIZE} />;
}
