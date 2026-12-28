'use client';

// app/kensington-and-chelsea/page.jsx — Kensington and Chelsea true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBKAC_TRUE_SIZE } from '@/lib/kensington-and-chelsea/true-size';

export default function KensingtonAndChelseaPage() {
  return <TrueSizeProvincePage data={GBKAC_TRUE_SIZE} />;
}
