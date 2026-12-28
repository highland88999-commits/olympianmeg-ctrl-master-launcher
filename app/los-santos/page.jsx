'use client';

// app/los-santos/page.jsx — Los Santos true-size world (Master World
// Nicaragua+Costa Rica+Panama, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { PA7_TRUE_SIZE } from '@/lib/los-santos/true-size';

export default function LosSantosPage() {
  return <TrueSizeProvincePage data={PA7_TRUE_SIZE} />;
}
