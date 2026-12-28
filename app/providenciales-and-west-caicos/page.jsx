'use client';

// app/providenciales-and-west-caicos/page.jsx — Providenciales and West Caicos true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { TCPAW_TRUE_SIZE } from '@/lib/providenciales-and-west-caicos/true-size';

export default function ProvidencialesAndWestCaicosPage() {
  return <TrueSizeProvincePage data={TCPAW_TRUE_SIZE} />;
}
