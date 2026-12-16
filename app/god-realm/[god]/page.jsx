'use client';
// Every god planet's 3D space (Merlin Dec 15 2026: build ALL 23
// remaining, same programme). Route /god-realm/<god>; Apollo keeps
// /apollo-realm. Nether names collide with portal realms, so this
// distinct route namespace is the resolution — flagged per god.
import { use } from 'react';
import GodRealmPage from '@/components/god-realms/GodRealmPage';
import { godFromRealmSlug } from '@/lib/god-realms/portal-media';
export default function GodRealmRoute({ params }) {
  const { god: slug } = use(params);
  const god = godFromRealmSlug(slug);
  if (!god) return null;
  return <GodRealmPage god={god} />;
}
