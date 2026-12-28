'use client';

// app/huancavelica/page.jsx — Huancavelica true-size world (Master World
// Peru+Bolivia, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { PEHUV_TRUE_SIZE } from '@/lib/huancavelica/true-size';

export default function HuancavelicaPage() {
  return <TrueSizeProvincePage data={PEHUV_TRUE_SIZE} />;
}
