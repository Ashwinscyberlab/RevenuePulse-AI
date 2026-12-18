import { supabase, isSupabaseConfigured } from "../../config/supabase";
import { mockStore } from "../../mockData";
import { AppError } from "../../middleware/error.middleware";

export interface CreateProductDTO {
  name: string;
  sku?: string;
  category_id?: string;
  description?: string;
  selling_price: number;
  purchase_price: number;
  stock_quantity: number;
  min_stock_level?: number;
  unit?: string;
}

export interface UpdateProductDTO {
  name?: string;
  sku?: string;
  category_id?: string;
  description?: string;
  selling_price?: number;
  purchase_price?: number;
  min_stock_level?: number;
  unit?: string;
}

export interface AdjustStockDTO {
  quantity_changed: number;
  transaction_type: "purchase" | "adjustment" | "return";
  notes?: string;
  user_id?: string;
}

export class ProductService {
  async list(businessId: string, search?: string, lowStockOnly?: boolean) {
    if (isSupabaseConfigured) {
      let query = supabase
        .from("products")
        .select("*, category:categories(id, name)")
        .eq("business_id", businessId)
        .is("deleted_at", null)
        .order("name", { ascending: true });

      if (search) {
        query = query.or(`name.ilike.%${search}%,sku.ilike.%${search}%`);
      }

      const { data, error } = await query;
      if (error) throw new AppError(error.message, 500);

      let list = data || [];
      if (lowStockOnly) {
        list = list.filter((p: any) => p.stock_quantity <= p.min_stock_level);
      }
      return list;
    }

    let list = mockStore.products.filter(
      (p) => p.business_id === businessId && !p.deleted_at
    );
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q))
      );
    }
    if (lowStockOnly) {
      list = list.filter((p) => p.stock_quantity <= p.min_stock_level);
    }
    return list.map((p) => {
      const cat = mockStore.categories.find((c) => c.id === p.category_id);
      return { ...p, category: cat ? { id: cat.id, name: cat.name } : null };
    });
  }

  async getById(id: string, businessId: string) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("products")
        .select("*, category:categories(id, name)")
        .eq("id", id)
        .eq("business_id", businessId)
        .is("deleted_at", null)
        .single();

      if (error || !data) throw new AppError("Product not found", 404);
      return data;
    }

    const prod = mockStore.products.find(
      (p) => p.id === id && p.business_id === businessId && !p.deleted_at
    );
    if (!prod) throw new AppError("Product not found", 404);
    const cat = mockStore.categories.find((c) => c.id === prod.category_id);
    return { ...prod, category: cat ? { id: cat.id, name: cat.name } : null };
  }

  async create(dto: CreateProductDTO, businessId: string) {
    if (dto.stock_quantity < 0) {
      throw new AppError("Initial stock quantity cannot be negative", 400);
    }

    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("products")
        .insert({
          ...dto,
          business_id: businessId,
        })
        .select()
        .single();

      if (error) throw new AppError(error.message, 500);

      if (dto.stock_quantity > 0) {
        await supabase.from("inventory_transactions").insert({
          business_id: businessId,
          product_id: data.id,
          transaction_type: "adjustment",
          quantity_changed: dto.stock_quantity,
          previous_stock: 0,
          new_stock: dto.stock_quantity,
          notes: "Initial inventory setup",
        });
      }

      return data;
    }

    const newProd = {
      id: "prod-" + Date.now(),
      business_id: businessId,
      ...dto,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      deleted_at: null,
    };
    mockStore.products.push(newProd);

    if (dto.stock_quantity > 0) {
      mockStore.inventory_transactions.push({
        id: "tx-" + Date.now(),
        business_id: businessId,
        product_id: newProd.id,
        transaction_type: "adjustment",
        quantity_changed: dto.stock_quantity,
        previous_stock: 0,
        new_stock: dto.stock_quantity,
        notes: "Initial inventory setup",
        created_at: new Date().toISOString(),
      });
    }

    return newProd;
  }

  async update(id: string, dto: UpdateProductDTO, businessId: string) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("products")
        .update({
          ...dto,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("business_id", businessId)
        .select()
        .single();

      if (error || !data) throw new AppError("Product not found or update failed", 404);
      return data;
    }

    const idx = mockStore.products.findIndex(
      (p) => p.id === id && p.business_id === businessId && !p.deleted_at
    );
    if (idx === -1) throw new AppError("Product not found", 404);

    mockStore.products[idx] = {
      ...mockStore.products[idx],
      ...dto,
      updated_at: new Date().toISOString(),
    };
    return mockStore.products[idx];
  }

  async adjustStock(id: string, dto: AdjustStockDTO, businessId: string) {
    const product = await this.getById(id, businessId);
    const previousStock = product.stock_quantity;
    const newStock = previousStock + dto.quantity_changed;

    if (newStock < 0) {
      throw new AppError(
        `Insufficient inventory. Cannot reduce stock below 0. Current: ${previousStock}, Requested change: ${dto.quantity_changed}`,
        400
      );
    }

    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("products")
        .update({
          stock_quantity: newStock,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("business_id", businessId)
        .select()
        .single();

      if (error || !data) throw new AppError("Failed to update stock", 500);

      await supabase.from("inventory_transactions").insert({
        business_id: businessId,
        product_id: id,
        transaction_type: dto.transaction_type,
        quantity_changed: dto.quantity_changed,
        previous_stock: previousStock,
        new_stock: newStock,
        notes: dto.notes || `Stock adjusted via ${dto.transaction_type}`,
        created_by: dto.user_id,
      });

      return data;
    }

    const idx = mockStore.products.findIndex(
      (p) => p.id === id && p.business_id === businessId && !p.deleted_at
    );
    if (idx === -1) throw new AppError("Product not found", 404);
    mockStore.products[idx].stock_quantity = newStock;
    mockStore.products[idx].updated_at = new Date().toISOString();

    mockStore.inventory_transactions.push({
      id: "tx-" + Date.now(),
      business_id: businessId,
      product_id: id,
      transaction_type: dto.transaction_type,
      quantity_changed: dto.quantity_changed,
      previous_stock: previousStock,
      new_stock: newStock,
      notes: dto.notes || `Stock adjusted via ${dto.transaction_type}`,
      created_by: dto.user_id,
      created_at: new Date().toISOString(),
    });

    return mockStore.products[idx];
  }

  async getTransactions(productId: string, businessId: string) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("inventory_transactions")
        .select("*")
        .eq("product_id", productId)
        .eq("business_id", businessId)
        .order("created_at", { ascending: false });

      if (error) throw new AppError(error.message, 500);
      return data || [];
    }

    return mockStore.inventory_transactions
      .filter((t) => t.product_id === productId && t.business_id === businessId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }
}

export const productService = new ProductService();
