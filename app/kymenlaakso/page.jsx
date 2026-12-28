'use client';

// app/kymenlaakso/page.jsx — Kymenlaakso true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { FIK2_TRUE_SIZE } from '@/lib/kymenlaakso/true-size';

export default function KymenlaaksoPage() {
  return <TrueSizeProvincePage data={FIK2_TRUE_SIZE} />;
}
