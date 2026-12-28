'use client';

// app/east-berbice-corentyne/page.jsx — East Berbice-Corentyne true-size world (Master World
// Venezuela+Guyana+Suriname+French Guiana, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GYEB_TRUE_SIZE } from '@/lib/east-berbice-corentyne/true-size';

export default function EastBerbiceCorentynePage() {
  return <TrueSizeProvincePage data={GYEB_TRUE_SIZE} />;
}
