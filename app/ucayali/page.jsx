'use client';

// app/ucayali/page.jsx — Ucayali true-size world (Master World
// Peru+Bolivia, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { PEUCA_TRUE_SIZE } from '@/lib/ucayali/true-size';

export default function UcayaliPage() {
  return <TrueSizeProvincePage data={PEUCA_TRUE_SIZE} />;
}
