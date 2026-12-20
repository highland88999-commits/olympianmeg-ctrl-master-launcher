'use client';
// The Reader Vault now lives in the ONE profile (Merlin, Dec 19):
// /vault lands on Your reading shelf, where saved Alexandria books
// merge into Saved. Nothing on this device is moved or dropped.
import ProfileRedirect from '@/components/profile/ProfileRedirect';
export default function Page() {
  return <ProfileRedirect path="/vault" id={undefined} username={undefined} />;
}
