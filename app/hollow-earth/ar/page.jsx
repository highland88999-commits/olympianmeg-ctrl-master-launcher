'use client';
import UniversalAR from '@/components/ar/UniversalAR';
import { arRealmById } from '@/lib/ar/registry';
export default function Page() { return <UniversalAR realm={arRealmById('monsterverse')} />; }
