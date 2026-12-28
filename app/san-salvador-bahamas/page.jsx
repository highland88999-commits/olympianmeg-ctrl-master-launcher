'use client';

// app/san-salvador-bahamas/page.jsx — San Salvador true-size world (Master World
// Caribbean batch 1, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BSSS_TRUE_SIZE } from '@/lib/san-salvador-bahamas/true-size';

export default function SanSalvadorBahamasPage() {
  return <TrueSizeProvincePage data={BSSS_TRUE_SIZE} />;
}
