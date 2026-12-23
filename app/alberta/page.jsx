'use client';

// app/alberta/page.jsx — Alberta exact mirror province (Merlin,
// Dec 22 2026), same as British Columbia: researched geography,
// fullscreen 3D, ControlsCore, compass, underground layer.
import ProvincePage from '@/components/provinces/ProvincePage';
import { ALBERTA } from '@/lib/alberta/geography';

export default function AlbertaPage() {
  return <ProvincePage data={ALBERTA} />;
}
