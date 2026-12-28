'use client';

// app/dauphin/page.jsx — Dauphin true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { LCD_TRUE_SIZE } from '@/lib/dauphin/true-size';

export default function DauphinPage() {
  return <TrueSizeProvincePage data={LCD_TRUE_SIZE} />;
}
