import { Request, Response, NextFunction } from "express";
import { supabase, isSupabaseConfigured } from "../config/supabase";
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

    // Development bypass if Supabase is not yet configured or dev token passed
    if (!isSupabaseConfigured || authHeader === "Bearer dev-token" || !authHeader) {
      if (process.env.NODE_ENV !== "production") {
        req.user = {
          id: DEV_DEFAULT_USER_ID,
          email: "owner@electronics-store.com",
          role: "owner",
        };
        req.businessId = headerBusinessId || DEV_DEFAULT_BUSINESS_ID;
        req.userRole = "owner";
        return next();
      }
      sendError(res, "Missing or invalid authorization token", 401, "UNAUTHORIZED");
      return;
    }

    const token = authHeader.replace(/^Bearer\s+/i, "");

    const { data: { user }, error } = await supabase.auth.getUser(token);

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
      .select("business_id, role")
      .eq("user_id", user.id);

    if (headerBusinessId) {
      query = query.eq("business_id", headerBusinessId);
    }

    const { data: members, error: memberError } = await query;

    if (memberError || !members || members.length === 0) {
      // User is logged in but hasn't joined/created a business workspace
      req.businessId = headerBusinessId || undefined;
      req.userRole = undefined;
      return next();
    }

    req.businessId = members[0].business_id;
    req.userRole = members[0].role;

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
