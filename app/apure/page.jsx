'use client';

// app/apure/page.jsx — Apure true-size world (Master World
// Venezuela+Guyana+Suriname+French Guiana, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { VEAP_TRUE_SIZE } from '@/lib/apure/true-size';

export default function ApurePage() {
  return <TrueSizeProvincePage data={VEAP_TRUE_SIZE} />;
}
