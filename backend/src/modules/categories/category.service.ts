import { supabase, isSupabaseConfigured } from "../../config/supabase";
import { mockStore } from "../../mockData";
import { AppError } from "../../middleware/error.middleware";

export interface CreateCategoryDTO {
  name: string;
  description?: string;
}

export class CategoryService {
  async list(businessId: string) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("business_id", businessId)
        .order("name", { ascending: true });

      if (error) throw new AppError(error.message, 500);
      return data || [];
    }
    return mockStore.categories.filter((c) => c.business_id === businessId);
  }

  async create(dto: CreateCategoryDTO, businessId: string) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("categories")
        .insert({
          ...dto,
          business_id: businessId,
        })
        .select()
        .single();

      if (error) throw new AppError(error.message, 500);
      return data;
    }

    const newCat = {
      id: "cat-" + Date.now(),
      business_id: businessId,
      ...dto,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockStore.categories.push(newCat);
    return newCat;
  }
}

export const categoryService = new CategoryService();
