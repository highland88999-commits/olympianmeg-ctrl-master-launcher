'use client';

// app/earth-1/page.jsx — Earth 1's door (Merlin Dec 26 2026:
// Earth 1 stands on Hestia beside the Statue of Liberty).
// Earth 1 itself — the cars-and-missiles world, vehicles only —
// lives in the hub (app/page.jsx vehicle menu + spawn picker),
// so this route is its portal landing: straight into that menu
// via ?enter=earth1, no duplicate copy of the world.

import { useEffect } from 'react';

export default function Earth1Page() {
  useEffect(() => {
    window.location.replace('/?enter=earth1');
  }, []);
  return (
    <main style={{
      minHeight: '100dvh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: '#0b1026', color: '#fff',
      fontFamily: 'system-ui, sans-serif', textAlign: 'center', padding: 24,
    }}>
      <div>
        <div style={{ fontSize: 28, fontWeight: 800 }}>🌍 Earth 1</div>
        <p style={{ opacity: 0.85, marginTop: 8 }}>
          Streets, driving, cars and missiles — opening the vehicle menu…
        </p>
      </div>
    </main>
  );
}
