'use client';

// app/cheshire-east/page.jsx — Cheshire East true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBCE_TRUE_SIZE } from '@/lib/cheshire-east/true-size';

export default function CheshireEastPage() {
  return <TrueSizeProvincePage data={GBCE_TRUE_SIZE} />;
}
