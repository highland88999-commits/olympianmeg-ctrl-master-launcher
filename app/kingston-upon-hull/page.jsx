'use client';

// app/kingston-upon-hull/page.jsx — Kingston upon Hull true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBKUH_TRUE_SIZE } from '@/lib/kingston-upon-hull/true-size';

export default function KingstonUponHullPage() {
  return <TrueSizeProvincePage data={GBKUH_TRUE_SIZE} />;
}
