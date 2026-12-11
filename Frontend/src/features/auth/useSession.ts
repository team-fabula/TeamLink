import { useEffect, useState } from 'react';

import { restoreSession } from '@/api/auth';
import { hasAccessToken } from '@/api/client';

export type SessionState = 'checking' | 'signedIn' | 'signedOut';

// Tells a screen whether someone is signed in.
// Right after a login the access token is already in memory. After a page reload it is gone,
// so we ask the server to trade the refresh cookie for a new one (restoreSession).
export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>(hasAccessToken() ? 'signedIn' : 'checking');

  useEffect(() => {
    if (state !== 'checking') return;

    let cancelled = false; // the screen may be gone by the time the server answers
    restoreSession().then((user) => {
      if (!cancelled) setState(user ? 'signedIn' : 'signedOut');
    });
    return () => {
      cancelled = true;
    };
  }, [state]);

  return state;
}
