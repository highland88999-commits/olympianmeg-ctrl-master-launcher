'use client';

// app/mre-og-romsdal/page.jsx — Møre og Romsdal true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { NOMOR_TRUE_SIZE } from '@/lib/mre-og-romsdal/true-size';

export default function MreOgRomsdalPage() {
  return <TrueSizeProvincePage data={NOMOR_TRUE_SIZE} />;
}
