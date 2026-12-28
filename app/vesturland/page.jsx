'use client';

// app/vesturland/page.jsx — Vesturland true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { ISV2_TRUE_SIZE } from '@/lib/vesturland/true-size';

export default function VesturlandPage() {
  return <TrueSizeProvincePage data={ISV2_TRUE_SIZE} />;
}
