import { supabase, supabaseAuth, isSupabaseConfigured } from "../../config/supabase";
import { env, isProductionEnvironment } from "../../config/env";
import { mockStore } from "../../mockData";
import { DEV_DEFAULT_USER_ID } from "../../middleware/auth.middleware";
import { AppError } from "../../middleware/error.middleware";

export interface CreateBusinessDTO {
  name: string;
  currency?: string;
  tax_gst_number?: string;
  phone?: string;
  email?: string;
  address?: string;
}

export type UpdateBusinessDTO = Partial<CreateBusinessDTO>;

export class AuthService {
  /**
   * Supabase Auth only accepts email addresses, but the sign-in screen
   * advertises "Email or Username". Resolve a username to its email before
   * calling Supabase, otherwise it fails with "Invalid login credentials".
   */
  private async resolveLoginEmail(identifier: string): Promise<string | null> {
    const trimmed = identifier.trim();
    if (!trimmed) return null;

    // Already an email address.
    if (trimmed.includes("@")) return trimmed;

    const needle = trimmed.toLowerCase();
    const safeNeedle = needle.replace(/[%_,()*\\]/g, "");
    if (!safeNeedle) return null;

    // Match username against the email local-part (e.g. "owner" ->
    // "owner@abcelectronics.com") or the profile's full name.
    const [{ data: byEmail }, { data: byName }] = await Promise.all([
      supabase
        .from("profiles")
        .select("email")
        .ilike("email", `${safeNeedle}@%`)
        .limit(1),
      supabase
        .from("profiles")
        .select("email")
        .ilike("full_name", safeNeedle)
        .limit(1),
    ]);

    const profileEmail = byEmail?.[0]?.email || byName?.[0]?.email;
    if (profileEmail) return profileEmail;

    // Built-in demo aliases shown on the login form.
    const demoEmail = env.DEMO_LOGIN_EMAIL.trim();
    const demoLocalPart = demoEmail.split("@")[0]?.toLowerCase();
    if (
      needle === env.DEMO_LOGIN_USERNAME.trim().toLowerCase() ||
      (demoLocalPart && needle === demoLocalPart)
    ) {
      return demoEmail;
    }

    return null;
  }

  async login(identifier: string, password: string) {
    if (isSupabaseConfigured) {
      const email = await this.resolveLoginEmail(identifier);
      if (!email) {
        throw new AppError("Invalid login credentials", 401, "INVALID_CREDENTIALS");
      }

      const { data, error } = await supabaseAuth.auth.signInWithPassword({ email, password });
      if (error || !data.session || !data.user) {
        throw new AppError(error?.message || "Invalid email or password", 401, "INVALID_CREDENTIALS");
      }
      const me = await this.getMe(data.user.id, undefined, data.user.email || undefined);
      return {
        token: data.session.access_token,
        user: {
          id: data.user.id,
          email: data.user.email,
          name: (data.user.user_metadata?.full_name as string) || data.user.email,
        },
        activeBusiness: me.activeBusiness,
        availableBusinesses: me.availableBusinesses,
      };
    }

    // Local development mock login (never available in production)
    if (isProductionEnvironment) {
      throw new AppError("Authentication is not configured", 503, "AUTH_NOT_CONFIGURED");
    }

    const activeBusiness = mockStore.businesses[0] || null;
    return {
      token: "dev-token",
      user: {
        id: DEV_DEFAULT_USER_ID,
        email: identifier,
        name: identifier.includes("@") ? identifier.split("@")[0] : identifier,
      },
      activeBusiness: activeBusiness ? { ...activeBusiness, userRole: "owner" } : null,
      availableBusinesses: mockStore.businesses.map((b) => ({ ...b, userRole: "owner" })),
    };
  }

  async getMe(userId: string, activeBusinessId?: string, userEmail?: string) {
    let activeBusiness = null;
    let availableBusinesses = [];

    if (isSupabaseConfigured) {
      const [{ data: profile, error: profileError }, { data: memberRows, error: memberError }] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("email, full_name, phone, avatar_url")
            .eq("id", userId)
            .maybeSingle(),
          supabase
            .from("business_members")
            .select("role, business:businesses(*)")
            .eq("user_id", userId)
            .order("created_at", { ascending: true }),
        ]);

      if (profileError || memberError) {
        throw new AppError(
          memberError?.message || profileError?.message || "Failed to load user workspace",
          500,
          "AUTH_ERROR"
        );
      }

      if (memberRows && memberRows.length > 0) {
        availableBusinesses = memberRows
          .filter((m: any) => m.business && !m.business.deleted_at)
          .map((m: any) => ({
            ...m.business,
            userRole: m.role,
          }));

        activeBusiness =
          availableBusinesses.find((b: any) => b.id === activeBusinessId) ||
          availableBusinesses[0] ||
          null;
      }

      return {
        user: {
          id: userId,
          email: profile?.email || userEmail || undefined,
          name: profile?.full_name || undefined,
        },
        activeBusiness,
        availableBusinesses,
      };
    }

    // Mock (local development only)
    if (isProductionEnvironment) {
      throw new AppError("Authentication is not configured", 503, "AUTH_NOT_CONFIGURED");
    }

    availableBusinesses = mockStore.businesses.map((b) => ({
      ...b,
      userRole: "owner",
    }));

    activeBusiness =
      availableBusinesses.find((b) => b.id === activeBusinessId) ||
      availableBusinesses[0];

    return {
      user: {
        id: userId,
        email: "owner@abcelectronics.com",
        name: "Shop Owner",
      },
      activeBusiness,
      availableBusinesses,
    };
  }

  async createBusiness(dto: CreateBusinessDTO, userId: string) {
    if (isSupabaseConfigured) {
      const baseSlug =
        dto.name
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 40) || "workspace";
      const slug = `${baseSlug}-${Date.now().toString(36)}${Math.random()
        .toString(36)
        .slice(2, 6)}`;
      const { data: biz, error: bizErr } = await supabase
        .from("businesses")
        .insert({
          name: dto.name,
          slug,
          owner_id: userId,
          currency: dto.currency || "INR",
          tax_gst_number: dto.tax_gst_number,
          phone: dto.phone,
          email: dto.email,
          address: dto.address,
        })
        .select()
        .single();

      if (bizErr) throw new AppError(bizErr.message, 500);

      // Add user as owner in business_members; roll back business on failure
      const { error: memberErr } = await supabase.from("business_members").insert({
        business_id: biz.id,
        user_id: userId,
        role: "owner",
      });

      if (memberErr) {
        await supabase.from("businesses").delete().eq("id", biz.id);
        throw new AppError(memberErr.message, 500);
      }

      return { ...biz, userRole: "owner" };
    }

    if (isProductionEnvironment) {
      throw new AppError("Authentication is not configured", 503, "AUTH_NOT_CONFIGURED");
    }

    const newBiz = {
      id: "biz-" + Date.now(),
      name: dto.name,
      slug: dto.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      owner_id: userId,
      currency: dto.currency || "INR",
      tax_gst_number: dto.tax_gst_number || "",
      phone: dto.phone || "",
      email: dto.email || "",
      address: dto.address || "",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    mockStore.businesses.push(newBiz);
    mockStore.business_members.push({
      id: "mem-" + Date.now(),
      business_id: newBiz.id,
      user_id: userId,
      role: "owner",
      created_at: new Date().toISOString(),
    });

    return newBiz;
  }

  async updateBusiness(businessId: string, dto: UpdateBusinessDTO) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("businesses")
        .update({
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.currency !== undefined && { currency: dto.currency }),
          ...(dto.tax_gst_number !== undefined && { tax_gst_number: dto.tax_gst_number }),
          ...(dto.phone !== undefined && { phone: dto.phone }),
          ...(dto.email !== undefined && { email: dto.email }),
          ...(dto.address !== undefined && { address: dto.address }),
          updated_at: new Date().toISOString(),
        })
        .eq("id", businessId)
        .select()
        .single();

      if (error || !data) throw new AppError(error?.message || "Business not found", 404);
      return data;
    }

    if (isProductionEnvironment) {
      throw new AppError("Authentication is not configured", 503, "AUTH_NOT_CONFIGURED");
    }

    const idx = mockStore.businesses.findIndex((b) => b.id === businessId);
    if (idx === -1) throw new AppError("Business not found", 404);

    mockStore.businesses[idx] = {
      ...mockStore.businesses[idx],
      ...dto,
      updated_at: new Date().toISOString(),
    };
    return mockStore.businesses[idx];
  }
}

export const authService = new AuthService();
