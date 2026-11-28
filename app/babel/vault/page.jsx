// The Babel vault moved to Miles' planet (Nov 28, 2026). This route
// keeps old links working — it forwards to /miles-vault.
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function BabelVaultRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/miles-vault');
  }, [router]);
  return (
    <main className="min-h-screen bg-black text-amber-100 px-4 py-10">
      <div className="mx-auto max-w-md text-center">
        <p className="text-amber-200">The vault moved to Miles&apos; planet…</p>
      </div>
    </main>
  );
}
