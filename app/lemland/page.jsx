'use client';

// app/lemland/page.jsx — Lemland true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { AXL_TRUE_SIZE } from '@/lib/lemland/true-size';

export default function LemlandPage() {
  return <TrueSizeProvincePage data={AXL_TRUE_SIZE} />;
}
