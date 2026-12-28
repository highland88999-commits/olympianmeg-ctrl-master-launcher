'use client';

// app/concepcion/page.jsx — Concepción true-size world (Master World
// Paraguay+Uruguay+Chile, Dec 27 2026, all units):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { PYCN_TRUE_SIZE } from '@/lib/concepcion/true-size';

export default function ConcepcionPage() {
  return <TrueSizeProvincePage data={PYCN_TRUE_SIZE} />;
}
