'use client';

// app/west-flanders/page.jsx — West Flanders true-size world (Master World
// Europe DE+Benelux, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BEWF_TRUE_SIZE } from '@/lib/west-flanders/true-size';

export default function WestFlandersPage() {
  return <TrueSizeProvincePage data={BEWF_TRUE_SIZE} />;
}
