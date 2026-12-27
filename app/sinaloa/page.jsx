'use client';

// app/sinaloa/page.jsx — Sinaloa true-size world (Master World
// Mexico batch 2, Dec 27 2026, second contiguous batch, 6 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { SIN_TRUE_SIZE } from '@/lib/sinaloa/true-size';

export default function SinaloaPage() {
  return <TrueSizeProvincePage data={SIN_TRUE_SIZE} />;
}
