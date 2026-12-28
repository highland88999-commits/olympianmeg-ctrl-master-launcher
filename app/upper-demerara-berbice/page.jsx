'use client';

// app/upper-demerara-berbice/page.jsx — Upper Demerara-Berbice true-size world (Master World
// Venezuela+Guyana+Suriname+French Guiana, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GYUD_TRUE_SIZE } from '@/lib/upper-demerara-berbice/true-size';

export default function UpperDemeraraBerbicePage() {
  return <TrueSizeProvincePage data={GYUD_TRUE_SIZE} />;
}
