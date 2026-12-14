import { Redirect } from 'expo-router';

import { useSession } from '@/features/auth/useSession';

// Start page: signed-in visitors go to /messaging, everyone else to sign in.
export default function Index() {
  const session = useSession();

  if (session === 'checking') return null; // the page background shows while we ask the server
  return <Redirect href={session === 'signedIn' ? '/messaging' : '/login'} />;
}
