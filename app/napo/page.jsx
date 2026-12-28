'use client';

// app/napo/page.jsx — Napo true-size world (Master World
// Colombia+Ecuador, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { ECNAP_TRUE_SIZE } from '@/lib/napo/true-size';

export default function NapoPage() {
  return <TrueSizeProvincePage data={ECNAP_TRUE_SIZE} />;
}
