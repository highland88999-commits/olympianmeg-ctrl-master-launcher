'use client';

// app/orkney/page.jsx — Orkney true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBO3_TRUE_SIZE } from '@/lib/orkney/true-size';

export default function OrkneyPage() {
  return <TrueSizeProvincePage data={GBO3_TRUE_SIZE} />;
}
