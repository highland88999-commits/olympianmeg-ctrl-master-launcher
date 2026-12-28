'use client';

// app/caazapa/page.jsx — Caazapá true-size world (Master World
// Paraguay+Uruguay+Chile, Dec 27 2026, all units):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { PYCZ_TRUE_SIZE } from '@/lib/caazapa/true-size';

export default function CaazapaPage() {
  return <TrueSizeProvincePage data={PYCZ_TRUE_SIZE} />;
}
