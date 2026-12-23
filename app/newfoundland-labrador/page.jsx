'use client';

// app/newfoundland-labrador/page.jsx — NL true-size mirror
// (Dec 23 2026): REM register verbatim + official patches plotted
// on true-size landmass/terrain (1 unit = 1 metre) with
// scale-to-fit zoom, layer by layer same as completed BC.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { NEWFOUNDLAND_LABRADOR_TRUE_SIZE } from '@/lib/newfoundland-labrador/true-size';

export default function NewfoundlandLabradorPage() {
  return <TrueSizeProvincePage data={NEWFOUNDLAND_LABRADOR_TRUE_SIZE} />;
}
