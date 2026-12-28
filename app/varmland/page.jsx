'use client';

// app/varmland/page.jsx — Värmland true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { SEV_TRUE_SIZE } from '@/lib/varmland/true-size';

export default function VarmlandPage() {
  return <TrueSizeProvincePage data={SEV_TRUE_SIZE} />;
}
