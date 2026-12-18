export const SESSION_COOKIE = "bizpulse_session";
export const TOKEN_COOKIE = "bizpulse_token";
export const ACTIVE_BUSINESS_KEY = "active_business_id";

export interface SessionUser {
  id: string;
  email?: string;
  name?: string;
}

export function setActiveBusinessId(businessId?: string | null): void {
  if (typeof window === "undefined") return;
  if (businessId) {
    window.localStorage.setItem(ACTIVE_BUSINESS_KEY, businessId);
  } else {
    window.localStorage.removeItem(ACTIVE_BUSINESS_KEY);
  }
}

export function storeSession(email?: string, token?: string, businessId?: string): void {
  if (typeof window === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  window.localStorage.setItem("loggedIn", "true");
  if (email) window.localStorage.setItem("auth_user_email", email);
  if (token) {
    window.localStorage.setItem("auth_token", token);
    window.document.cookie = `${TOKEN_COOKIE}=${encodeURIComponent(token)}; path=/; max-age=86400; SameSite=Lax${secure}`;
  }
  setActiveBusinessId(businessId);
  window.document.cookie = `${SESSION_COOKIE}=true; path=/; max-age=86400; SameSite=Lax${secure}`;
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem("loggedIn");
  window.localStorage.removeItem("auth_user_email");
  window.localStorage.removeItem("auth_token");
  window.localStorage.removeItem(ACTIVE_BUSINESS_KEY);
  window.document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0`;
  window.document.cookie = `${TOKEN_COOKIE}=; path=/; max-age=0`;
}
