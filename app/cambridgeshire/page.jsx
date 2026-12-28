'use client';

// app/cambridgeshire/page.jsx — Cambridgeshire true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBC3_TRUE_SIZE } from '@/lib/cambridgeshire/true-size';

export default function CambridgeshirePage() {
  return <TrueSizeProvincePage data={GBC3_TRUE_SIZE} />;
}
