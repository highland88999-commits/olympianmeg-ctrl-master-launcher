'use client';

// app/oppland/page.jsx — Oppland true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { NOO_TRUE_SIZE } from '@/lib/oppland/true-size';

export default function OpplandPage() {
  return <TrueSizeProvincePage data={NOO_TRUE_SIZE} />;
}
