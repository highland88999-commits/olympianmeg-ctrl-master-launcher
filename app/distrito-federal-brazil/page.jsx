'use client';

// app/distrito-federal-brazil/page.jsx — Distrito Federal true-size world (Master World
// Brazil, Dec 27 2026, all states):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BRDF_TRUE_SIZE } from '@/lib/distrito-federal-brazil/true-size';

export default function DistritoFederalBrazilPage() {
  return <TrueSizeProvincePage data={BRDF_TRUE_SIZE} />;
}
