'use client';

// app/pastaza/page.jsx — Pastaza true-size world (Master World
// Colombia+Ecuador, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { ECPAS_TRUE_SIZE } from '@/lib/pastaza/true-size';

export default function PastazaPage() {
  return <TrueSizeProvincePage data={ECPAS_TRUE_SIZE} />;
}
