// @ts-ignore Deno resolves remote Supabase imports at edge-function runtime.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.8';
import { getRequiredEnv } from './env.ts';

export function createServiceClient() {
  return createClient(
    getRequiredEnv('SUPABASE_URL'),
    getRequiredEnv('SUPABASE_SERVICE_ROLE_KEY'),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}

export function getProjectUrl(): string {
  return getRequiredEnv('SUPABASE_URL');
}

export function getServiceRoleKey(): string {
  return getRequiredEnv('SUPABASE_SERVICE_ROLE_KEY');
}
