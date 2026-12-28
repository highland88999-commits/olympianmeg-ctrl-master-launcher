'use client';

// app/niedersachsen/page.jsx — Niedersachsen true-size world (Master World
// Europe DE+Benelux, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { DEN_TRUE_SIZE } from '@/lib/niedersachsen/true-size';

export default function NiedersachsenPage() {
  return <TrueSizeProvincePage data={DEN_TRUE_SIZE} />;
}
