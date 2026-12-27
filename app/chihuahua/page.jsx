'use client';

// app/chihuahua/page.jsx — Chihuahua true-size world (Master World
// Mexico batch 2, Dec 27 2026, second contiguous batch, 6 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { CHH_TRUE_SIZE } from '@/lib/chihuahua/true-size';

export default function ChihuahuaPage() {
  return <TrueSizeProvincePage data={CHH_TRUE_SIZE} />;
}
