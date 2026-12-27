'use client';

// app/distrito-federal/page.jsx — Ciudad de México true-size world (Master World
// Mexico batch 7, Dec 27 2026, seventh contiguous batch, 25 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { CDMX_TRUE_SIZE } from '@/lib/distrito-federal/true-size';

export default function CiudadDeMexicoPage() {
  return <TrueSizeProvincePage data={CDMX_TRUE_SIZE} />;
}
