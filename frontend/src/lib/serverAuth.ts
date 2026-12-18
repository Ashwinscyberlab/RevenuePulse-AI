import { cookies } from "next/headers";
import { SESSION_COOKIE, TOKEN_COOKIE, type SessionUser } from "./auth";
import { apiRequest, type Me } from "./api";

export async function validateSessionToken(token?: string): Promise<SessionUser | null> {
  try {
    const me = await apiRequest<Me>(
      "/auth/me",
      token ? { headers: { Authorization: `Bearer ${token}` } } : {}
    );
    return me.user ?? null;
  } catch {
    return null;
  }
}

export async function getAuthenticatedSession(): Promise<SessionUser | null> {
  try {
    const jar = await cookies();
    if (jar.get(SESSION_COOKIE)?.value !== "true") return null;
    const token = jar.get(TOKEN_COOKIE)?.value;
    return await validateSessionToken(token);
  } catch {
    return null;
  }
}
