'use client';

// app/isles-of-scilly/page.jsx — Isles of Scilly true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBIOS_TRUE_SIZE } from '@/lib/isles-of-scilly/true-size';

export default function IslesOfScillyPage() {
  return <TrueSizeProvincePage data={GBIOS_TRUE_SIZE} />;
}
