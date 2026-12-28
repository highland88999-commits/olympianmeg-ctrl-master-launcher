'use client';

// app/barking-and-dagenham/page.jsx — Barking and Dagenham true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBBAD_TRUE_SIZE } from '@/lib/barking-and-dagenham/true-size';

export default function BarkingAndDagenhamPage() {
  return <TrueSizeProvincePage data={GBBAD_TRUE_SIZE} />;
}
