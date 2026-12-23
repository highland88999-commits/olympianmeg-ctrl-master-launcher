'use client';

// app/manitoba/page.jsx — Manitoba true-size mirror (Dec 23 2026):
// REM register verbatim + official patches plotted on true-size
// landmass/terrain (1 unit = 1 metre) with scale-to-fit zoom,
// layer by layer same as completed BC. This true version
// overwrites the compressed mirror route.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { MB_TRUE_SIZE } from '@/lib/manitoba/true-size';

export default function ManitobaPage() {
  return <TrueSizeProvincePage data={MB_TRUE_SIZE} />;
}
