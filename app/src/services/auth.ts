import { createClient } from '@supabase/supabase-js';
import { AUTH_MODE, SUPABASE_ANON_KEY, SUPABASE_URL } from '../app/authConfig';
import { createStubAuthService } from './mockAuth';
import { createNccuAuthService } from './nccuAuth';

export { configureStubAuth, findUser, listDemoUsers, resetStubAuth, signOutStub } from './mockAuth';
export { nccuNameOf, type NccuAuthService } from './nccuAuth';

export function createAuthService() {
  const demo = createStubAuthService();
  const client = AUTH_MODE === 'nccu'
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, storageKey: 'rebook.nccu.session' } })
    : null;
  const nccu = client ? createNccuAuthService(client.auth, demo) : null;
  // client：App 用來同步共用資料（app/cloudSync.ts）；只用公開的 anon key，權限由資料庫 RLS 把關
  return { auth: nccu ?? demo, nccu, client };
}
