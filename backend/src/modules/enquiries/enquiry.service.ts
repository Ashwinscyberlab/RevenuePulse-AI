import { supabase, isSupabaseConfigured } from "../../config/supabase";
import { mockStore } from "../../mockData";
import { AppError } from "../../middleware/error.middleware";

export interface CreateEnquiryDTO {
  customer_id?: string;
  customer_name?: string;
  customer_contact?: string;
  title: string;
  priority?: "low" | "medium" | "high" | "urgent";
  notes?: string;
  initial_message?: string;
}

export interface AddEnquiryMessageDTO {
  message: string;
  sender_type: "customer" | "business" | "ai";
  sender_id?: string;
  is_ai_generated?: boolean;
}

export class EnquiryService {
  async list(businessId: string, status?: string) {
    if (isSupabaseConfigured) {
      let query = supabase
        .from("enquiries")
        .select("*, customer:customers(id, name, email, phone)")
        .eq("business_id", businessId)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });

      if (status) {
        query = query.eq("status", status);
      }

      const { data, error } = await query;
      if (error) throw new AppError(error.message, 500);
      return data || [];
    }

    let list = mockStore.enquiries.filter(
      (e) => e.business_id === businessId && !e.deleted_at
    );
    if (status) {
      list = list.filter((e) => e.status === status);
    }
    return list.map((e) => {
      const cust = mockStore.customers.find((c) => c.id === e.customer_id);
      return {
        ...e,
        customer: cust
          ? { id: cust.id, name: cust.name, email: cust.email, phone: cust.phone }
          : null,
      };
    });
  }

  async getById(id: string, businessId: string) {
    if (isSupabaseConfigured) {
      const { data: enquiry, error } = await supabase
        .from("enquiries")
        .select("*, customer:customers(id, name, email, phone)")
        .eq("id", id)
        .eq("business_id", businessId)
        .is("deleted_at", null)
        .single();

      if (error || !enquiry) throw new AppError("Enquiry not found", 404);

      const { data: messages } = await supabase
        .from("enquiry_messages")
        .select("*")
        .eq("enquiry_id", id)
        .order("created_at", { ascending: true });

      return { ...enquiry, messages: messages || [] };
    }

    const enq = mockStore.enquiries.find(
      (e) => e.id === id && e.business_id === businessId && !e.deleted_at
    );
    if (!enq) throw new AppError("Enquiry not found", 404);

    const cust = mockStore.customers.find((c) => c.id === enq.customer_id);
    const messages = mockStore.enquiry_messages.filter((m) => m.enquiry_id === id);

    return {
      ...enq,
      customer: cust
        ? { id: cust.id, name: cust.name, email: cust.email, phone: cust.phone }
        : null,
      messages,
    };
  }

  async create(dto: CreateEnquiryDTO, businessId: string) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("enquiries")
        .insert({
          business_id: businessId,
          customer_id: dto.customer_id,
          customer_name: dto.customer_name,
          customer_contact: dto.customer_contact,
          title: dto.title,
          priority: dto.priority || "medium",
          notes: dto.notes,
          status: "new",
        })
        .select()
        .single();

      if (error) throw new AppError(error.message, 500);

      if (dto.initial_message) {
        await supabase.from("enquiry_messages").insert({
          enquiry_id: data.id,
          sender_type: "customer",
          message: dto.initial_message,
        });
      }

      return data;
    }

    const newEnq = {
      id: "enq-" + Date.now(),
      business_id: businessId,
      customer_id: dto.customer_id || null,
      customer_name: dto.customer_name || "",
      customer_contact: dto.customer_contact || "",
      title: dto.title,
      priority: dto.priority || "medium",
      status: "new",
      notes: dto.notes || "",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      deleted_at: null,
    };

    mockStore.enquiries.unshift(newEnq);

    if (dto.initial_message) {
      mockStore.enquiry_messages.push({
        id: "enq-msg-" + Date.now(),
        enquiry_id: newEnq.id,
        sender_type: "customer",
        message: dto.initial_message,
        is_ai_generated: false,
        created_at: new Date().toISOString(),
      });
    }

    return newEnq;
  }

  async updateStatus(
    id: string,
    status: "new" | "in_progress" | "responded" | "converted" | "closed",
    businessId: string
  ) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("enquiries")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id)
        .eq("business_id", businessId)
        .select()
        .single();

      if (error || !data) throw new AppError("Failed to update enquiry status", 404);
      return data;
    }

    const idx = mockStore.enquiries.findIndex(
      (e) => e.id === id && e.business_id === businessId && !e.deleted_at
    );
    if (idx === -1) throw new AppError("Enquiry not found", 404);

    mockStore.enquiries[idx].status = status;
    mockStore.enquiries[idx].updated_at = new Date().toISOString();
    return mockStore.enquiries[idx];
  }

  async addMessage(enquiryId: string, dto: AddEnquiryMessageDTO, businessId: string) {
    await this.getById(enquiryId, businessId); // ensure existence and ownership

    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from("enquiry_messages")
        .insert({
          enquiry_id: enquiryId,
          sender_type: dto.sender_type,
          sender_id: dto.sender_id,
          message: dto.message,
          is_ai_generated: Boolean(dto.is_ai_generated),
        })
        .select()
        .single();

      if (error) throw new AppError(error.message, 500);

      // If business or AI responded, mark enquiry as responded
      if (dto.sender_type === "business" || dto.sender_type === "ai") {
        await supabase
          .from("enquiries")
          .update({ status: "responded", updated_at: new Date().toISOString() })
          .eq("id", enquiryId);
      }

      return data;
    }

    const newMsg = {
      id: "enq-msg-" + Date.now(),
      enquiry_id: enquiryId,
      sender_type: dto.sender_type,
      sender_id: dto.sender_id || null,
      message: dto.message,
      is_ai_generated: Boolean(dto.is_ai_generated),
      created_at: new Date().toISOString(),
    };
    mockStore.enquiry_messages.push(newMsg);

    const enqIdx = mockStore.enquiries.findIndex((e) => e.id === enquiryId);
    if (enqIdx !== -1) {
      if (dto.sender_type === "business" || dto.sender_type === "ai") {
        mockStore.enquiries[enqIdx].status = "responded";
      }
      mockStore.enquiries[enqIdx].updated_at = new Date().toISOString();
    }

    return newMsg;
  }
}

export const enquiryService = new EnquiryService();
