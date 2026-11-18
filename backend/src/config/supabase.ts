import { createClient } from "@supabase/supabase-js";
import { env } from "./env";

export const isSupabaseConfigured = Boolean(
  env.SUPABASE_URL &&
  !env.SUPABASE_URL.includes("your-project") &&
  env.SUPABASE_SERVICE_KEY &&
  !env.SUPABASE_SERVICE_KEY.includes("dummy")
);

export const supabase = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);
