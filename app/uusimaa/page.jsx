'use client';

// app/uusimaa/page.jsx — Uusimaa true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { FIU_TRUE_SIZE } from '@/lib/uusimaa/true-size';

export default function UusimaaPage() {
  return <TrueSizeProvincePage data={FIU_TRUE_SIZE} />;
}
