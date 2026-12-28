'use client';

// app/herrera/page.jsx — Herrera true-size world (Master World
// Nicaragua+Costa Rica+Panama, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { PA6_TRUE_SIZE } from '@/lib/herrera/true-size';

export default function HerreraPage() {
  return <TrueSizeProvincePage data={PA6_TRUE_SIZE} />;
}
