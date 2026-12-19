import { createClient } from "@supabase/supabase-js";
import { env } from "./env";

export const isSupabaseConfigured = Boolean(
  env.SUPABASE_URL &&
  !env.SUPABASE_URL.includes("your-project") &&
  env.SUPABASE_SERVICE_KEY &&
  !env.SUPABASE_SERVICE_KEY.includes("dummy") &&
  !env.SUPABASE_SERVICE_KEY.includes("your-supabase")
);

const authOptions = {
  autoRefreshToken: false,
  persistSession: false,
  detectSessionInUrl: false,
};

// Data queries always run with the service-role key. Pinning the token prevents
// Supabase Auth operations from overriding database requests with a user JWT.
export const supabase = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_KEY,
  {
    accessToken: async () => env.SUPABASE_SERVICE_KEY,
    auth: authOptions,
  }
);

// Dedicated client for Supabase Auth operations (sign-in, token verification).
export const supabaseAuth = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_KEY,
  {
    auth: authOptions,
  }
);
