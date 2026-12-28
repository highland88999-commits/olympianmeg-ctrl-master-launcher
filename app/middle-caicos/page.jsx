'use client';

// app/middle-caicos/page.jsx — Middle Caicos true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { TCMC_TRUE_SIZE } from '@/lib/middle-caicos/true-size';

export default function MiddleCaicosPage() {
  return <TrueSizeProvincePage data={TCMC_TRUE_SIZE} />;
}
