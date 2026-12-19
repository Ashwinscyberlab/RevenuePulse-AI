import { Request, Response, NextFunction } from "express";
import { supabase, supabaseAuth, isSupabaseConfigured } from "../config/supabase";
import { isProductionEnvironment } from "../config/env";
import { sendError } from "../utils/response";

export interface AuthenticatedUser {
  id: string;
  email?: string;
  role?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      businessId?: string;
      userRole?: string;
    }
  }
}

// Default development business and user ID for local offline testing
export const DEV_DEFAULT_BUSINESS_ID = "00000000-0000-0000-0000-000000000001";
export const DEV_DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000002";

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const headerBusinessId = req.headers["x-business-id"] as string;
    const isDevToken = authHeader === "Bearer dev-token";

    // Development-only bypass. Mock authentication is never available in production,
    // including Vercel preview/production deployments that leave NODE_ENV unset.
    if (!isProductionEnvironment && (!isSupabaseConfigured || isDevToken || !authHeader)) {
      req.user = {
        id: DEV_DEFAULT_USER_ID,
        email: "owner@electronics-store.com",
        role: "owner",
      };
      req.businessId = headerBusinessId || DEV_DEFAULT_BUSINESS_ID;
      req.userRole = "owner";
      return next();
    }

    if (!isSupabaseConfigured) {
      sendError(
        res,
        "Authentication service is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_KEY.",
        503,
        "AUTH_NOT_CONFIGURED"
      );
      return;
    }

    if (!authHeader) {
      sendError(res, "Missing or invalid authorization token", 401, "UNAUTHORIZED");
      return;
    }

    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token || token === "dev-token") {
      sendError(res, "Invalid or expired session token", 401, "UNAUTHORIZED");
      return;
    }

    const { data: { user }, error } = await supabaseAuth.auth.getUser(token);

    if (error || !user) {
      sendError(res, "Invalid or expired session token", 401, "UNAUTHORIZED");
      return;
    }

    req.user = {
      id: user.id,
      email: user.email,
    };

    // Determine business membership
    let query = supabase
      .from("business_members")
      .select("business_id, role, business:businesses(id, deleted_at)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });

    if (headerBusinessId) {
      query = query.eq("business_id", headerBusinessId);
    }

    const { data: members, error: memberError } = await query;

    if (memberError) {
      sendError(res, "Failed to verify business membership", 500, "AUTH_ERROR");
      return;
    }

    const activeMembers = (members || []).filter(
      (member: any) => member.business && !member.business.deleted_at
    );

    if (activeMembers.length === 0) {
      // Never trust a client-supplied business id the user does not belong to.
      if (headerBusinessId) {
        sendError(
          res,
          "You are not a member of the requested business workspace",
          403,
          "FORBIDDEN_BUSINESS"
        );
        return;
      }

      // User is logged in but hasn't joined/created a business workspace
      req.businessId = undefined;
      req.userRole = undefined;
      return next();
    }

    req.businessId = activeMembers[0].business_id;
    req.userRole = activeMembers[0].role;

    next();
  } catch (err: any) {
    sendError(res, "Authentication error: " + err.message, 500, "AUTH_ERROR");
  }
}

export function requireBusiness(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.businessId) {
    sendError(
      res,
      "No active business workspace found. Please select or create a business.",
      403,
      "NO_BUSINESS_WORKSPACE"
    );
    return;
  }
  next();
}

export function requireBusinessRole(allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.businessId) {
      sendError(
        res,
        "No active business workspace found. Please select or create a business.",
        403,
        "NO_BUSINESS_WORKSPACE"
      );
      return;
    }

    if (!req.userRole || !allowedRoles.includes(req.userRole)) {
      sendError(
        res,
        "You do not have permission to perform this action",
        403,
        "FORBIDDEN_ROLE"
      );
      return;
    }

    next();
  };
}

export const requireBusinessAdmin = requireBusinessRole(["owner", "admin"]);
