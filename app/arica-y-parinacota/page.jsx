'use client';

// app/arica-y-parinacota/page.jsx — Arica y Parinacota true-size world (Master World
// Paraguay+Uruguay+Chile, Dec 27 2026, all units):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { CLAP_TRUE_SIZE } from '@/lib/arica-y-parinacota/true-size';

export default function AricaYParinacotaPage() {
  return <TrueSizeProvincePage data={CLAP_TRUE_SIZE} />;
}
