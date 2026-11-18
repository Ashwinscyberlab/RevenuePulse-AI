import { supabase, isSupabaseConfigured } from "../../config/supabase";
import { mockStore } from "../../mockData";
import { AppError } from "../../middleware/error.middleware";

export interface CreateCustomerDTO {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
}

export interface UpdateCustomerDTO {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
}

export class CustomerService {
  async list(businessId: string, search?: string) {
    if (isSupabaseConfigured) {
      let query = supabase
        .from("customers")
        .select("*")
        .eq("business_id", businessId)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });

      if (search) {
        query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`);
      }

      const { data, error } = await query;
      if (error) throw new AppError(error.message, 500);
      return data || [];
    }

    // Mock fallback
    let list = mockStore.customers.filter(
      (c) => c.business_id === businessId && !c.deleted_at
    );
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.email && c.email.toLowerCase().includes(q)) ||
          (c.phone && c.phone.includes(q))
      );
    }
    return list;
  }

  async getById(id: string, businessId: string) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .eq("id", id)
        .eq("business_id", businessId)
        .is("deleted_at", null)
        .single();

      if (error || !data) throw new AppError("Customer not found", 404);
      return data;
    }

    const customer = mockStore.customers.find(
      (c) => c.id === id && c.business_id === businessId && !c.deleted_at
    );
    if (!customer) throw new AppError("Customer not found", 404);
    return customer;
  }

  async create(dto: CreateCustomerDTO, businessId: string) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("customers")
        .insert({
          ...dto,
          business_id: businessId,
        })
        .select()
        .single();

      if (error) throw new AppError(error.message, 500);
      return data;
    }

    const newCustomer = {
      id: "cust-" + Date.now(),
      business_id: businessId,
      ...dto,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      deleted_at: null,
    };
    mockStore.customers.unshift(newCustomer);
    return newCustomer;
  }

  async update(id: string, dto: UpdateCustomerDTO, businessId: string) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("customers")
        .update({
          ...dto,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("business_id", businessId)
        .select()
        .single();

      if (error || !data) throw new AppError("Customer not found or update failed", 404);
      return data;
    }

    const idx = mockStore.customers.findIndex(
      (c) => c.id === id && c.business_id === businessId && !c.deleted_at
    );
    if (idx === -1) throw new AppError("Customer not found", 404);

    mockStore.customers[idx] = {
      ...mockStore.customers[idx],
      ...dto,
      updated_at: new Date().toISOString(),
    };
    return mockStore.customers[idx];
  }

  async delete(id: string, businessId: string) {
    if (isSupabaseConfigured) {
      const { error } = await supabase
        .from("customers")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id)
        .eq("business_id", businessId);

      if (error) throw new AppError(error.message, 500);
      return { id };
    }

    const idx = mockStore.customers.findIndex(
      (c) => c.id === id && c.business_id === businessId && !c.deleted_at
    );
    if (idx === -1) throw new AppError("Customer not found", 404);
    mockStore.customers[idx].deleted_at = new Date().toISOString();
    return { id };
  }
}

export const customerService = new CustomerService();
