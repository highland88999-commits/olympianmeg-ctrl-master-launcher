'use client';

// app/swindon/page.jsx — Swindon true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBS19_TRUE_SIZE } from '@/lib/swindon/true-size';

export default function SwindonPage() {
  return <TrueSizeProvincePage data={GBS19_TRUE_SIZE} />;
}
