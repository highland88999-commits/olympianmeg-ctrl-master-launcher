'use client';

// app/prince-edward-island/page.jsx — PEI true-size mirror
// (Dec 23 2026): REM register verbatim + official patches plotted
// on true-size landmass/terrain (1 unit = 1 metre) with
// scale-to-fit zoom, layer by layer same as completed BC.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { PRINCE_EDWARD_ISLAND_TRUE_SIZE } from '@/lib/prince-edward-island/true-size';

export default function PrinceEdwardIslandPage() {
  return <TrueSizeProvincePage data={PRINCE_EDWARD_ISLAND_TRUE_SIZE} />;
}
