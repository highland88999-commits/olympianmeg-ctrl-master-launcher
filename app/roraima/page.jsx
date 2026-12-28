'use client';

// app/roraima/page.jsx — Roraima true-size world (Master World
// Brazil, Dec 27 2026, all states):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BRRR_TRUE_SIZE } from '@/lib/roraima/true-size';

export default function RoraimaPage() {
  return <TrueSizeProvincePage data={BRRR_TRUE_SIZE} />;
}
