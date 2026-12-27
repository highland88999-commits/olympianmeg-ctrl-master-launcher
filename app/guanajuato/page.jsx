'use client';

// app/guanajuato/page.jsx — Guanajuato true-size world (Master World
// Mexico batch 5, Dec 27 2026, fifth contiguous batch, 17 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GTO_TRUE_SIZE } from '@/lib/guanajuato/true-size';

export default function GuanajuatoPage() {
  return <TrueSizeProvincePage data={GTO_TRUE_SIZE} />;
}
