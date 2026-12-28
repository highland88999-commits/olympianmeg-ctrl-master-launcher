'use client';

// app/durazno/page.jsx — Durazno true-size world (Master World
// Paraguay+Uruguay+Chile, Dec 27 2026, all units):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { UYDU_TRUE_SIZE } from '@/lib/durazno/true-size';

export default function DuraznoPage() {
  return <TrueSizeProvincePage data={UYDU_TRUE_SIZE} />;
}
