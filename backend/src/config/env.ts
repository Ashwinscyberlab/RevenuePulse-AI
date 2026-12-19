import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const EnvSchema = z.object({
  PORT: z.string().default("3001"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  SUPABASE_URL: z.string().default("https://your-project.supabase.co"),
  SUPABASE_SERVICE_KEY: z.string().default("dummy-service-key-for-dev"),
  SUPABASE_ANON_KEY: z.string().default("dummy-anon-key-for-dev"),
  OPENROUTER_API_KEY: z.string().default("dummy-openrouter-key-for-dev"),
  OPENROUTER_MODEL: z.string().default("meta-llama/llama-3.3-70b-instruct"),
  USE_MOCK_AI: z.string().default("true"),
  FRONTEND_URL: z.string().default("http://localhost:3000"),
  DEMO_LOGIN_USERNAME: z.string().default("admin"),
  DEMO_LOGIN_EMAIL: z.string().default("owner@abcelectronics.com"),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.format());
  // If in development with missing vars, fallback with defaults
  process.exit(1);
}

export const env = parsed.data;

export const isProductionEnvironment =
  env.NODE_ENV === "production" ||
  process.env.VERCEL_ENV === "production" ||
  process.env.VERCEL_ENV === "preview";
