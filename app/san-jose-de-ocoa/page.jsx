'use client';

// app/san-jose-de-ocoa/page.jsx — San José de Ocoa true-size world (Master World
// Caribbean batch 1, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { DOSO_TRUE_SIZE } from '@/lib/san-jose-de-ocoa/true-size';

export default function SanJoseDeOcoaPage() {
  return <TrueSizeProvincePage data={DOSO_TRUE_SIZE} />;
}
