'use client';

// app/christ-church-nichola-town/page.jsx — Christ Church Nichola Town true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { KNCC_TRUE_SIZE } from '@/lib/christ-church-nichola-town/true-size';

export default function ChristChurchNicholaTownPage() {
  return <TrueSizeProvincePage data={KNCC_TRUE_SIZE} />;
}
