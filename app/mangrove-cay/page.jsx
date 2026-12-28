'use client';

// app/mangrove-cay/page.jsx — Mangrove Cay true-size world (Master World
// Caribbean batch 1, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BSMC_TRUE_SIZE } from '@/lib/mangrove-cay/true-size';

export default function MangroveCayPage() {
  return <TrueSizeProvincePage data={BSMC_TRUE_SIZE} />;
}
