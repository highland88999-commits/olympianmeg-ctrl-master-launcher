'use client';

// app/libertador-general-bernardo-o-higgins/page.jsx — Libertador General Bernardo O'Higgins true-size world (Master World
// Paraguay+Uruguay+Chile, Dec 27 2026, all units):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { CLLI_TRUE_SIZE } from '@/lib/libertador-general-bernardo-o-higgins/true-size';

export default function LibertadorGeneralBernardoOHigginsPage() {
  return <TrueSizeProvincePage data={CLLI_TRUE_SIZE} />;
}
