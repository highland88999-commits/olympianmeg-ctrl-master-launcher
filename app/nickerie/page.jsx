'use client';

// app/nickerie/page.jsx — Nickerie true-size world (Master World
// Venezuela+Guyana+Suriname+French Guiana, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { SRNI_TRUE_SIZE } from '@/lib/nickerie/true-size';

export default function NickeriePage() {
  return <TrueSizeProvincePage data={SRNI_TRUE_SIZE} />;
}
