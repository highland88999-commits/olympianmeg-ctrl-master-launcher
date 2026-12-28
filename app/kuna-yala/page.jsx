'use client';

// app/kuna-yala/page.jsx — Kuna Yala true-size world (Master World
// Nicaragua+Costa Rica+Panama, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { PAKY_TRUE_SIZE } from '@/lib/kuna-yala/true-size';

export default function KunaYalaPage() {
  return <TrueSizeProvincePage data={PAKY_TRUE_SIZE} />;
}
