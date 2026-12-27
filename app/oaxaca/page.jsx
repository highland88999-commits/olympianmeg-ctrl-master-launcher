'use client';

// app/oaxaca/page.jsx — Oaxaca true-size world (Master World
// Mexico batch 8, Dec 27 2026, eighth contiguous batch, 28 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { OAX_TRUE_SIZE } from '@/lib/oaxaca/true-size';

export default function OaxacaPage() {
  return <TrueSizeProvincePage data={OAX_TRUE_SIZE} />;
}
