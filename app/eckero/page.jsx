'use client';

// app/eckero/page.jsx — Eckerö true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { AXE_TRUE_SIZE } from '@/lib/eckero/true-size';

export default function EckeroPage() {
  return <TrueSizeProvincePage data={AXE_TRUE_SIZE} />;
}
