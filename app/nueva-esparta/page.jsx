'use client';

// app/nueva-esparta/page.jsx — Nueva Esparta true-size world (Master World
// Venezuela+Guyana+Suriname+French Guiana, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { VENE_TRUE_SIZE } from '@/lib/nueva-esparta/true-size';

export default function NuevaEspartaPage() {
  return <TrueSizeProvincePage data={VENE_TRUE_SIZE} />;
}
