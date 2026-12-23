'use client';

// app/manitoba/page.jsx — Manitoba exact mirror province (Merlin,
// Dec 22 2026), same as British Columbia: researched geography,
// fullscreen 3D, ControlsCore, compass, underground layer.
import ProvincePage from '@/components/provinces/ProvincePage';
import { MANITOBA } from '@/lib/manitoba/geography';

export default function ManitobaPage() {
  return <ProvincePage data={MANITOBA} />;
}
