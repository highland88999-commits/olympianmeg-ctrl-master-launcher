'use client';

// app/stann-creek/page.jsx — Stann Creek true-size world (Master World
// Belize all-6, Dec 27 2026, 6 of the 6 districts):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World Belize view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BZSC_TRUE_SIZE } from '@/lib/stann-creek/true-size';

export default function StannCreekPage() {
  return <TrueSizeProvincePage data={BZSC_TRUE_SIZE} />;
}
