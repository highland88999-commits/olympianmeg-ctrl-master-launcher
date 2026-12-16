'use client';
// Every god planet's 3D space (Merlin Dec 15 2026: build ALL 23
// remaining, same programme). Route /god-realm/<god>; Apollo keeps
// /apollo-realm. Nether names collide with portal realms, so this
// distinct route namespace is the resolution — flagged per god.
//
// CRASH FIX (Dec 16 2026, React error #438 on iPhone Safari):
// this route used the React 19 / Next 15 idiom
//   const { god: slug } = use(params);
// but the app is Next 14 / React 18, where params is a PLAIN
// OBJECT, not a Promise. React's use() only accepts a thenable or
// a context, so use(params) threw #438 "An unsupported type was
// passed to use(): [object Object]" on every god realm (Apollo
// survived only because /apollo-realm is a static route). The
// house pattern for client dynamic routes is useParams() from
// next/navigation (see app/agora/post/[id]/page.jsx), which
// returns the plain params object synchronously.
import { useParams } from 'next/navigation';
import GodRealmPage from '@/components/god-realms/GodRealmPage';
import { godFromRealmSlug } from '@/lib/god-realms/portal-media';
export default function GodRealmRoute() {
  const params = useParams();
  const slug = Array.isArray(params?.god) ? params.god[0] : params?.god;
  const god = godFromRealmSlug(slug);
  if (!god) return null;
  return <GodRealmPage god={god} />;
}
