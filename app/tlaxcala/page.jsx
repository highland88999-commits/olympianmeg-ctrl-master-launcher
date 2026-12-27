'use client';

// app/tlaxcala/page.jsx — Tlaxcala true-size world (Master World
// Mexico batch 7, Dec 27 2026, seventh contiguous batch, 25 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { TLA_TRUE_SIZE } from '@/lib/tlaxcala/true-size';

export default function TlaxcalaPage() {
  return <TrueSizeProvincePage data={TLA_TRUE_SIZE} />;
}
