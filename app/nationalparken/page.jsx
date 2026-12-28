'use client';

// app/nationalparken/page.jsx — Nationalparken true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GLN_TRUE_SIZE } from '@/lib/nationalparken/true-size';

export default function NationalparkenPage() {
  return <TrueSizeProvincePage data={GLN_TRUE_SIZE} />;
}
