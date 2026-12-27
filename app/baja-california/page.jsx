'use client';

// app/baja-california/page.jsx — Baja California true-size world (Master World
// Mexico batch 1, Dec 27 2026, first contiguous batch of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BCN_TRUE_SIZE } from '@/lib/baja-california/true-size';

export default function BajaCaliforniaPage() {
  return <TrueSizeProvincePage data={BCN_TRUE_SIZE} />;
}
