'use client';

// app/saskatchewan/page.jsx — Saskatchewan exact mirror province (Merlin,
// Dec 22 2026), same as British Columbia: researched geography,
// fullscreen 3D, ControlsCore, compass, underground layer.
import ProvincePage from '@/components/provinces/ProvincePage';
import { SASKATCHEWAN } from '@/lib/saskatchewan/geography';

export default function SaskatchewanPage() {
  return <ProvincePage data={SASKATCHEWAN} />;
}
