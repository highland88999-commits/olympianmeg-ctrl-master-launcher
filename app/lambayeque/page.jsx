'use client';

// app/lambayeque/page.jsx — Lambayeque true-size world (Master World
// Peru+Bolivia, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { PELAM_TRUE_SIZE } from '@/lib/lambayeque/true-size';

export default function LambayequePage() {
  return <TrueSizeProvincePage data={PELAM_TRUE_SIZE} />;
}
