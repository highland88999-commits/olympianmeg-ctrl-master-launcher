'use client';

// app/bocas-del-toro/page.jsx — Bocas del Toro true-size world (Master World
// Nicaragua+Costa Rica+Panama, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { PA1_TRUE_SIZE } from '@/lib/bocas-del-toro/true-size';

export default function BocasDelToroPage() {
  return <TrueSizeProvincePage data={PA1_TRUE_SIZE} />;
}
