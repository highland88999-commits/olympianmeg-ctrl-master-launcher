'use client';

// app/veracruz/page.jsx — Veracruz true-size world (Master World
// Mexico batch 8, Dec 27 2026, eighth contiguous batch, 28 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { VER_TRUE_SIZE } from '@/lib/veracruz/true-size';

export default function VeracruzPage() {
  return <TrueSizeProvincePage data={VER_TRUE_SIZE} />;
}
