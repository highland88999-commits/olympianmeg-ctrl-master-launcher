'use client';

// app/monaghan/page.jsx — Monaghan true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { IEM3_TRUE_SIZE } from '@/lib/monaghan/true-size';

export default function MonaghanPage() {
  return <TrueSizeProvincePage data={IEM3_TRUE_SIZE} />;
}
