'use client';

// app/las-tunas/page.jsx — Las Tunas true-size world (Master World
// Caribbean batch 1, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { CULT_TRUE_SIZE } from '@/lib/las-tunas/true-size';

export default function LasTunasPage() {
  return <TrueSizeProvincePage data={CULT_TRUE_SIZE} />;
}
