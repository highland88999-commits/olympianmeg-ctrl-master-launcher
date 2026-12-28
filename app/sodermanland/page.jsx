'use client';

// app/sodermanland/page.jsx — Södermanland true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { SES3_TRUE_SIZE } from '@/lib/sodermanland/true-size';

export default function SodermanlandPage() {
  return <TrueSizeProvincePage data={SES3_TRUE_SIZE} />;
}
