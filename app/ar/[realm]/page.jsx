'use client';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import UniversalAR from '@/components/ar/UniversalAR';
import { arRealmById } from '@/lib/ar/registry';

export default function RealmARPage() {
  const params = useParams();
  const realm = arRealmById(params?.realm);
  if (!realm) return (
    <main style={{ minHeight: '100dvh', background: '#0a0a1c', color: '#fff', fontFamily: 'system-ui, sans-serif', padding: 32 }}>
      <h1>That realm has no AR mode yet.</h1>
      <p>It takes one registry entry to add it.</p>
      <Link href="/ar" style={{ color: '#ffd97a' }}>See every AR realm</Link>
    </main>
  );
  return <UniversalAR realm={realm} />;
}
