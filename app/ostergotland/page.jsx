'use client';

// app/ostergotland/page.jsx — Östergötland true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { SEO2_TRUE_SIZE } from '@/lib/ostergotland/true-size';

export default function OstergotlandPage() {
  return <TrueSizeProvincePage data={SEO2_TRUE_SIZE} />;
}
