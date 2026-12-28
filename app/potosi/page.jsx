'use client';

// app/potosi/page.jsx — Potosí true-size world (Master World
// Peru+Bolivia, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BOP_TRUE_SIZE } from '@/lib/potosi/true-size';

export default function PotosiPage() {
  return <TrueSizeProvincePage data={BOP_TRUE_SIZE} />;
}
