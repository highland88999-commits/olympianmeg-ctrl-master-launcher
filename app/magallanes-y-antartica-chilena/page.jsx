'use client';

// app/magallanes-y-antartica-chilena/page.jsx — Magallanes y Antártica Chilena true-size world (Master World
// Paraguay+Uruguay+Chile, Dec 27 2026, all units):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { CLMA_TRUE_SIZE } from '@/lib/magallanes-y-antartica-chilena/true-size';

export default function MagallanesYAntarticaChilenaPage() {
  return <TrueSizeProvincePage data={CLMA_TRUE_SIZE} />;
}
