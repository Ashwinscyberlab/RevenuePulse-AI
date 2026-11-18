import { supabase, isSupabaseConfigured } from "../../config/supabase";
import { mockStore } from "../../mockData";
import { AppError } from "../../middleware/error.middleware";

export interface CreateBusinessDTO {
  name: string;
  currency?: string;
  tax_gst_number?: string;
  phone?: string;
  email?: string;
  address?: string;
}

export class AuthService {
  async getMe(userId: string, activeBusinessId?: string) {
    let activeBusiness = null;
    let availableBusinesses = [];

    if (isSupabaseConfigured) {
      const { data: memberRows } = await supabase
        .from("business_members")
        .select("role, business:businesses(*)")
        .eq("user_id", userId);

      if (memberRows && memberRows.length > 0) {
        availableBusinesses = memberRows.map((m: any) => ({
          ...m.business,
          userRole: m.role,
        }));

        activeBusiness =
          availableBusinesses.find((b: any) => b.id === activeBusinessId) ||
          availableBusinesses[0];
      }

      return {
        user: { id: userId },
        activeBusiness,
        availableBusinesses,
      };
    }

    // Mock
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
      const slug = dto.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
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

      // Add user as owner in business_members
      await supabase.from("business_members").insert({
        business_id: biz.id,
        user_id: userId,
        role: "owner",
      });

      return biz;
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
}

export const authService = new AuthService();
