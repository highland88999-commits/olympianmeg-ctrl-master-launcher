'use client';

// app/nova-scotia/page.jsx — Nova Scotia true-size mirror
// (Dec 23 2026): REM register verbatim + official patches plotted
// on true-size landmass/terrain (1 unit = 1 metre) with
// scale-to-fit zoom, layer by layer same as completed BC.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { NOVA_SCOTIA_TRUE_SIZE } from '@/lib/nova-scotia/true-size';

export default function NovaScotiaPage() {
  return <TrueSizeProvincePage data={NOVA_SCOTIA_TRUE_SIZE} />;
}
