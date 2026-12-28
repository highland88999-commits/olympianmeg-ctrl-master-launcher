'use client';

// app/potaro-siparuni/page.jsx — Potaro-Siparuni true-size world (Master World
// Venezuela+Guyana+Suriname+French Guiana, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GYPT_TRUE_SIZE } from '@/lib/potaro-siparuni/true-size';

export default function PotaroSiparuniPage() {
  return <TrueSizeProvincePage data={GYPT_TRUE_SIZE} />;
}
