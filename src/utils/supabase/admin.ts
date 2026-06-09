import { createClient } from '@supabase/supabase-js'

/**
 * HIGH PRIVILEGE CLIENT
 * This client bypasses RLS. 
 * Use ONLY for system-level operations like initial profile creation
 * or administrative cleanup. NEVER expose this to the browser.
 */
export const createAdminClient = async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

  if (!serviceRoleKey) {
    throw new Error('CRITICAL: SUPABASE_SERVICE_ROLE_KEY is missing from environment.')
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })
}
