import { createClient } from '@supabase/supabase-js';
import { AUTH_MODE, SUPABASE_ANON_KEY, SUPABASE_URL } from '../app/authConfig';
import { createStubAuthService } from './mockAuth';
import { createNccuAuthService } from './nccuAuth';

export { configureStubAuth, findUser, listDemoUsers, resetStubAuth, signOutStub } from './mockAuth';
export { nccuNameOf, type NccuAuthService } from './nccuAuth';

export function createAuthService() {
  const demo = createStubAuthService();
  const nccu = AUTH_MODE === 'nccu'
    ? createNccuAuthService(createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, storageKey: 'rebook.nccu.session' },
    }).auth, demo)
    : null;
  return { auth: nccu ?? demo, nccu };
}
