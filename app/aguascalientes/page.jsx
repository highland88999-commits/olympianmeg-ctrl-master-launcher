'use client';

// app/aguascalientes/page.jsx — Aguascalientes true-size world (Master World
// Mexico batch 5, Dec 27 2026, fifth contiguous batch, 17 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { AGS_TRUE_SIZE } from '@/lib/aguascalientes/true-size';

export default function AguascalientesPage() {
  return <TrueSizeProvincePage data={AGS_TRUE_SIZE} />;
}
