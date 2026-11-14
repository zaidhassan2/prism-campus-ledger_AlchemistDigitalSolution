import { createClient } from "@supabase/supabase-js";
import { env } from "./env.js";

const supabaseUrl = env.SUPABASE_URL || "http://localhost:54321";
const supabaseAnonKey = env.SUPABASE_ANON_KEY || "dummy-anon-key";
const supabaseServiceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY || "dummy-service-role-key";

/**
 * Supabase admin client using the service role key.
 * Only used on the server; has administrative privileges to perform database operations
 * and invoke RPC functions.
 */
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

/**
 * Supabase public client with the anon key.
 * Used for authentication (verifying tokens, handling login sessions).
 */
export const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});
