'use client';

// app/sonsonate/page.jsx — Sonsonate true-size world (Master World
// Honduras+El Salvador, Dec 27 2026, all departments):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { SVSO_TRUE_SIZE } from '@/lib/sonsonate/true-size';

export default function SonsonatePage() {
  return <TrueSizeProvincePage data={SVSO_TRUE_SIZE} />;
}
