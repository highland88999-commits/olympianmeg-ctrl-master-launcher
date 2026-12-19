'use client';
import { useParams } from 'next/navigation';
import ProfileRedirect from '@/components/profile/ProfileRedirect';
export default function Page() {
  const params = useParams();
  return <ProfileRedirect path="/u" username={params?.username} />;
}
