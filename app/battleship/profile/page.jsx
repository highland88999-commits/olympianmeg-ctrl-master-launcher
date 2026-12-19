'use client';
// One profile now (Merlin Dec 19): this old route redirects into /profile.
import ProfileRedirect from '@/components/profile/ProfileRedirect';
export default function Page() {
  return <ProfileRedirect path="/battleship/profile"   />;
}
