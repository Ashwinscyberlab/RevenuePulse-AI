-- ====================================================================
-- AI-Powered Small Business Management System
-- Complete Database Schema (PostgreSQL / Supabase)
-- ====================================================================

-- 1. Helper Function: Automatic updated_at timestamp trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Profiles (Linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

DROP TRIGGER IF EXISTS set_profiles_updated_at ON profiles;
CREATE TRIGGER set_profiles_updated_at
BEFORE UPDATE ON profiles
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 3. Businesses (Tenant Workspaces)
CREATE TABLE IF NOT EXISTS businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE,
  owner_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  currency TEXT DEFAULT 'INR',
  tax_gst_number TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  logo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

DROP TRIGGER IF EXISTS set_businesses_updated_at ON businesses;
CREATE TRIGGER set_businesses_updated_at
BEFORE UPDATE ON businesses
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 4. Business Members & Roles
CREATE TABLE IF NOT EXISTS business_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'employee' CHECK (role IN ('owner', 'admin', 'manager', 'employee')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (business_id, user_id)
);

DROP TRIGGER IF EXISTS set_business_members_updated_at ON business_members;
CREATE TRIGGER set_business_members_updated_at
BEFORE UPDATE ON business_members
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 5. Customers
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  address TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

DROP TRIGGER IF EXISTS set_customers_updated_at ON customers;
CREATE TRIGGER set_customers_updated_at
BEFORE UPDATE ON customers
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 6. Enquiries
CREATE TABLE IF NOT EXISTS enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  customer_name TEXT,
  customer_contact TEXT,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'responded', 'converted', 'closed')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  assigned_to UUID REFERENCES profiles(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

DROP TRIGGER IF EXISTS set_enquiries_updated_at ON enquiries;
CREATE TRIGGER set_enquiries_updated_at
BEFORE UPDATE ON enquiries
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 7. Enquiry Messages
CREATE TABLE IF NOT EXISTS enquiry_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id UUID NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('customer', 'business', 'ai')),
  sender_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  is_ai_generated BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Categories
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

DROP TRIGGER IF EXISTS set_categories_updated_at ON categories;
CREATE TRIGGER set_categories_updated_at
BEFORE UPDATE ON categories
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 9. Products & Inventory
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  sku TEXT,
  description TEXT,
  selling_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  purchase_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  min_stock_level INTEGER NOT NULL DEFAULT 5,
  unit TEXT DEFAULT 'units',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

DROP TRIGGER IF EXISTS set_products_updated_at ON products;
CREATE TRIGGER set_products_updated_at
BEFORE UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 10. Inventory Transactions (Stock audit trail)
CREATE TABLE IF NOT EXISTS inventory_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('purchase', 'sale', 'adjustment', 'return')),
  quantity_changed INTEGER NOT NULL,
  previous_stock INTEGER NOT NULL,
  new_stock INTEGER NOT NULL,
  reference_id UUID,
  notes TEXT,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Orders
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  order_number TEXT NOT NULL,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  enquiry_id UUID REFERENCES enquiries(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'confirmed', 'processing', 'completed', 'cancelled')),
  subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
  discount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  tax NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total NUMERIC(12, 2) NOT NULL DEFAULT 0,
  notes TEXT,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

DROP TRIGGER IF EXISTS set_orders_updated_at ON orders;
CREATE TRIGGER set_orders_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 12. Order Items
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  sku TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. Invoices
CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'issued', 'partially_paid', 'paid', 'overdue', 'cancelled')),
  subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
  discount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  tax NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total NUMERIC(12, 2) NOT NULL DEFAULT 0,
  amount_paid NUMERIC(12, 2) NOT NULL DEFAULT 0,
  balance_due NUMERIC(12, 2) NOT NULL DEFAULT 0,
  due_date DATE,
  pdf_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

DROP TRIGGER IF EXISTS set_invoices_updated_at ON invoices;
CREATE TRIGGER set_invoices_updated_at
BEFORE UPDATE ON invoices
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 14. Invoice Items
CREATE TABLE IF NOT EXISTS invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 18.00,
  gst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. Payments
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  payment_number TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'upi', 'bank_transfer', 'cheque', 'card', 'other')),
  transaction_ref TEXT,
  payment_date TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT,
  recorded_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. AI Conversations
CREATE TABLE IF NOT EXISTS ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT DEFAULT 'Business Operations Assistant',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

DROP TRIGGER IF EXISTS set_ai_conversations_updated_at ON ai_conversations;
CREATE TRIGGER set_ai_conversations_updated_at
BEFORE UPDATE ON ai_conversations
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 17. AI Messages
CREATE TABLE IF NOT EXISTS ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  sender TEXT NOT NULL CHECK (sender IN ('user', 'assistant', 'system')),
  message TEXT NOT NULL,
  model_name TEXT,
  tokens_used INTEGER,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====================================================================
-- Performance Indexes
-- ====================================================================
CREATE INDEX IF NOT EXISTS idx_business_members_business ON business_members(business_id);
CREATE INDEX IF NOT EXISTS idx_business_members_user ON business_members(user_id);
CREATE INDEX IF NOT EXISTS idx_customers_business ON customers(business_id);
CREATE INDEX IF NOT EXISTS idx_enquiries_business ON enquiries(business_id);
CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries(business_id, status);
CREATE INDEX IF NOT EXISTS idx_products_business ON products(business_id);
CREATE INDEX IF NOT EXISTS idx_inventory_tx_product ON inventory_transactions(product_id);
CREATE INDEX IF NOT EXISTS idx_orders_business ON orders(business_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_business_order_number ON orders(business_id, order_number);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(business_id, status);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_invoices_business ON invoices(business_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_invoices_business_invoice_number ON invoices(business_id, invoice_number);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(business_id, status);
CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_ai_messages_conv ON ai_messages(conversation_id);

-- ====================================================================
-- Stored Procedures / RPC Functions
-- ====================================================================

-- Atomic Order Confirmation with Stock Deduction
CREATE OR REPLACE FUNCTION confirm_order_and_deduct_stock(
  p_order_id UUID,
  p_business_id UUID,
  p_user_id UUID
)
RETURNS JSONB AS $$
DECLARE
  v_item RECORD;
  v_current_stock INTEGER;
  v_new_stock INTEGER;
  v_order_status TEXT;
BEGIN
  -- 1. Check order exists and status
  SELECT status INTO v_order_status
  FROM orders
  WHERE id = p_order_id AND business_id = p_business_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found for this business';
  END IF;

  IF v_order_status = 'confirmed' THEN
    RAISE EXCEPTION 'Order is already confirmed';
  END IF;

  -- 2. Validate availability and deduct stock for each line item
  FOR v_item IN
    SELECT product_id, product_name, quantity
    FROM order_items
    WHERE order_id = p_order_id
  LOOP
    IF v_item.product_id IS NOT NULL THEN
      -- Lock the product row for update
      SELECT stock_quantity INTO v_current_stock
      FROM products
      WHERE id = v_item.product_id AND business_id = p_business_id
      FOR UPDATE;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Product % not found in current inventory', v_item.product_name;
      END IF;

      IF v_current_stock < v_item.quantity THEN
        RAISE EXCEPTION 'Insufficient stock for product "%". Requested: %, Available: %',
          v_item.product_name, v_item.quantity, v_current_stock;
      END IF;

      v_new_stock := v_current_stock - v_item.quantity;

      -- Update stock quantity
      UPDATE products
      SET stock_quantity = v_new_stock
      WHERE id = v_item.product_id;

      -- Record inventory audit log
      INSERT INTO inventory_transactions (
        business_id,
        product_id,
        transaction_type,
        quantity_changed,
        previous_stock,
        new_stock,
        reference_id,
        notes,
        created_by
      ) VALUES (
        p_business_id,
        v_item.product_id,
        'sale',
        -v_item.quantity,
        v_current_stock,
        v_new_stock,
        p_order_id,
        'Stock deduction for confirmed order #' || p_order_id,
        p_user_id
      );
    END IF;
  END LOOP;

  -- 3. Update order status to confirmed
  UPDATE orders
  SET status = 'confirmed', updated_at = NOW()
  WHERE id = p_order_id;

  RETURN jsonb_build_object('success', true, 'order_id', p_order_id, 'status', 'confirmed');
END;
$$ LANGUAGE plpgsql;

-- Sequential Invoice Number Generator (Per Business, collision-safe)
CREATE OR REPLACE FUNCTION generate_next_invoice_number(p_business_id UUID)
RETURNS TEXT AS $$
DECLARE
  v_next INTEGER;
BEGIN
  -- Serialize numbering for this business within the transaction
  PERFORM pg_advisory_xact_lock(hashtext('invoice_number:' || p_business_id::TEXT));

  SELECT COALESCE(
    MAX(NULLIF(regexp_replace(invoice_number, '[^0-9]', '', 'g'), '')::INTEGER),
    0
  ) + 1
  INTO v_next
  FROM invoices
  WHERE business_id = p_business_id;

  RETURN 'INV-' || LPAD(v_next::TEXT, 5, '0');
END;
$$ LANGUAGE plpgsql;

-- Sequential Order Number Generator (Per Business, collision-safe)
CREATE OR REPLACE FUNCTION generate_next_order_number(p_business_id UUID)
RETURNS TEXT AS $$
DECLARE
  v_next INTEGER;
BEGIN
  -- Serialize numbering for this business within the transaction
  PERFORM pg_advisory_xact_lock(hashtext('order_number:' || p_business_id::TEXT));

  SELECT COALESCE(
    MAX(NULLIF(regexp_replace(order_number, '[^0-9]', '', 'g'), '')::INTEGER),
    0
  ) + 1
  INTO v_next
  FROM orders
  WHERE business_id = p_business_id;

  RETURN 'ORD-' || LPAD(v_next::TEXT, 5, '0');
END;
$$ LANGUAGE plpgsql;

-- ====================================================================
-- Auth Integration: auto-create profile row on Supabase Auth signup
-- ====================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'avatar_url',
    NEW.raw_user_meta_data ->> 'phone'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url),
    phone = COALESCE(EXCLUDED.phone, public.profiles.phone),
    updated_at = NOW();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ====================================================================
-- Row Level Security (Multi-tenant isolation)
-- ====================================================================
-- NOTE: The Express backend uses the service_role key and therefore
-- bypasses RLS. These policies protect direct Supabase access from the
-- browser using the anon key.

CREATE OR REPLACE FUNCTION public.is_business_member(p_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.business_members
    WHERE business_id = p_business_id
      AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_business_admin(p_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.business_members
    WHERE business_id = p_business_id
      AND user_id = auth.uid()
      AND role IN ('owner', 'admin')
  );
$$;

-- Profiles (user can only access their own profile)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid());
DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());
DROP POLICY IF EXISTS profiles_delete_own ON public.profiles;
CREATE POLICY profiles_delete_own ON public.profiles
  FOR DELETE TO authenticated
  USING (id = auth.uid());

-- Businesses
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS businesses_select_member ON public.businesses;
CREATE POLICY businesses_select_member ON public.businesses
  FOR SELECT TO authenticated
  USING (public.is_business_member(id));
DROP POLICY IF EXISTS businesses_insert_owner ON public.businesses;
CREATE POLICY businesses_insert_owner ON public.businesses
  FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid());
DROP POLICY IF EXISTS businesses_update_admin ON public.businesses;
CREATE POLICY businesses_update_admin ON public.businesses
  FOR UPDATE TO authenticated
  USING (public.is_business_admin(id))
  WITH CHECK (public.is_business_admin(id));
DROP POLICY IF EXISTS businesses_delete_admin ON public.businesses;
CREATE POLICY businesses_delete_admin ON public.businesses
  FOR DELETE TO authenticated
  USING (public.is_business_admin(id));

-- Business members
ALTER TABLE public.business_members ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS business_members_select_member ON public.business_members;
CREATE POLICY business_members_select_member ON public.business_members
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_business_member(business_id));
DROP POLICY IF EXISTS business_members_insert_owner_or_admin ON public.business_members;
CREATE POLICY business_members_insert_owner_or_admin ON public.business_members
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_business_admin(business_id)
    OR (
      user_id = auth.uid()
      AND EXISTS (
        SELECT 1 FROM public.businesses b
        WHERE b.id = business_id AND b.owner_id = auth.uid()
      )
    )
  );
DROP POLICY IF EXISTS business_members_update_admin ON public.business_members;
CREATE POLICY business_members_update_admin ON public.business_members
  FOR UPDATE TO authenticated
  USING (public.is_business_admin(business_id))
  WITH CHECK (public.is_business_admin(business_id));
DROP POLICY IF EXISTS business_members_delete_admin ON public.business_members;
CREATE POLICY business_members_delete_admin ON public.business_members
  FOR DELETE TO authenticated
  USING (public.is_business_admin(business_id));

-- Business-owned tables with a direct business_id column
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS customers_select_member ON public.customers;
CREATE POLICY customers_select_member ON public.customers
  FOR SELECT TO authenticated USING (public.is_business_member(business_id));
DROP POLICY IF EXISTS customers_insert_member ON public.customers;
CREATE POLICY customers_insert_member ON public.customers
  FOR INSERT TO authenticated WITH CHECK (public.is_business_member(business_id));
DROP POLICY IF EXISTS customers_update_member ON public.customers;
CREATE POLICY customers_update_member ON public.customers
  FOR UPDATE TO authenticated
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));
DROP POLICY IF EXISTS customers_delete_member ON public.customers;
CREATE POLICY customers_delete_member ON public.customers
  FOR DELETE TO authenticated USING (public.is_business_member(business_id));

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS categories_select_member ON public.categories;
CREATE POLICY categories_select_member ON public.categories
  FOR SELECT TO authenticated USING (public.is_business_member(business_id));
DROP POLICY IF EXISTS categories_insert_member ON public.categories;
CREATE POLICY categories_insert_member ON public.categories
  FOR INSERT TO authenticated WITH CHECK (public.is_business_member(business_id));
DROP POLICY IF EXISTS categories_update_member ON public.categories;
CREATE POLICY categories_update_member ON public.categories
  FOR UPDATE TO authenticated
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));
DROP POLICY IF EXISTS categories_delete_member ON public.categories;
CREATE POLICY categories_delete_member ON public.categories
  FOR DELETE TO authenticated USING (public.is_business_member(business_id));

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS products_select_member ON public.products;
CREATE POLICY products_select_member ON public.products
  FOR SELECT TO authenticated USING (public.is_business_member(business_id));
DROP POLICY IF EXISTS products_insert_member ON public.products;
CREATE POLICY products_insert_member ON public.products
  FOR INSERT TO authenticated WITH CHECK (public.is_business_member(business_id));
DROP POLICY IF EXISTS products_update_member ON public.products;
CREATE POLICY products_update_member ON public.products
  FOR UPDATE TO authenticated
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));
DROP POLICY IF EXISTS products_delete_member ON public.products;
CREATE POLICY products_delete_member ON public.products
  FOR DELETE TO authenticated USING (public.is_business_member(business_id));

ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS enquiries_select_member ON public.enquiries;
CREATE POLICY enquiries_select_member ON public.enquiries
  FOR SELECT TO authenticated USING (public.is_business_member(business_id));
DROP POLICY IF EXISTS enquiries_insert_member ON public.enquiries;
CREATE POLICY enquiries_insert_member ON public.enquiries
  FOR INSERT TO authenticated WITH CHECK (public.is_business_member(business_id));
DROP POLICY IF EXISTS enquiries_update_member ON public.enquiries;
CREATE POLICY enquiries_update_member ON public.enquiries
  FOR UPDATE TO authenticated
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));
DROP POLICY IF EXISTS enquiries_delete_member ON public.enquiries;
CREATE POLICY enquiries_delete_member ON public.enquiries
  FOR DELETE TO authenticated USING (public.is_business_member(business_id));

ALTER TABLE public.inventory_transactions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS inventory_transactions_select_member ON public.inventory_transactions;
CREATE POLICY inventory_transactions_select_member ON public.inventory_transactions
  FOR SELECT TO authenticated USING (public.is_business_member(business_id));
DROP POLICY IF EXISTS inventory_transactions_insert_member ON public.inventory_transactions;
CREATE POLICY inventory_transactions_insert_member ON public.inventory_transactions
  FOR INSERT TO authenticated WITH CHECK (public.is_business_member(business_id));

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS orders_select_member ON public.orders;
CREATE POLICY orders_select_member ON public.orders
  FOR SELECT TO authenticated USING (public.is_business_member(business_id));
DROP POLICY IF EXISTS orders_insert_member ON public.orders;
CREATE POLICY orders_insert_member ON public.orders
  FOR INSERT TO authenticated WITH CHECK (public.is_business_member(business_id));
DROP POLICY IF EXISTS orders_update_member ON public.orders;
CREATE POLICY orders_update_member ON public.orders
  FOR UPDATE TO authenticated
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));
DROP POLICY IF EXISTS orders_delete_member ON public.orders;
CREATE POLICY orders_delete_member ON public.orders
  FOR DELETE TO authenticated USING (public.is_business_member(business_id));

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS invoices_select_member ON public.invoices;
CREATE POLICY invoices_select_member ON public.invoices
  FOR SELECT TO authenticated USING (public.is_business_member(business_id));
DROP POLICY IF EXISTS invoices_insert_member ON public.invoices;
CREATE POLICY invoices_insert_member ON public.invoices
  FOR INSERT TO authenticated WITH CHECK (public.is_business_member(business_id));
DROP POLICY IF EXISTS invoices_update_member ON public.invoices;
CREATE POLICY invoices_update_member ON public.invoices
  FOR UPDATE TO authenticated
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));
DROP POLICY IF EXISTS invoices_delete_member ON public.invoices;
CREATE POLICY invoices_delete_member ON public.invoices
  FOR DELETE TO authenticated USING (public.is_business_member(business_id));

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS payments_select_member ON public.payments;
CREATE POLICY payments_select_member ON public.payments
  FOR SELECT TO authenticated USING (public.is_business_member(business_id));
DROP POLICY IF EXISTS payments_insert_member ON public.payments;
CREATE POLICY payments_insert_member ON public.payments
  FOR INSERT TO authenticated WITH CHECK (public.is_business_member(business_id));
DROP POLICY IF EXISTS payments_update_member ON public.payments;
CREATE POLICY payments_update_member ON public.payments
  FOR UPDATE TO authenticated
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));
DROP POLICY IF EXISTS payments_delete_member ON public.payments;
CREATE POLICY payments_delete_member ON public.payments
  FOR DELETE TO authenticated USING (public.is_business_member(business_id));

-- Child tables without a business_id column inherit access from their parent
ALTER TABLE public.enquiry_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS enquiry_messages_select_member ON public.enquiry_messages;
CREATE POLICY enquiry_messages_select_member ON public.enquiry_messages
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.enquiries e
    WHERE e.id = enquiry_id AND public.is_business_member(e.business_id)
  ));
DROP POLICY IF EXISTS enquiry_messages_insert_member ON public.enquiry_messages;
CREATE POLICY enquiry_messages_insert_member ON public.enquiry_messages
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.enquiries e
    WHERE e.id = enquiry_id AND public.is_business_member(e.business_id)
  ));
DROP POLICY IF EXISTS enquiry_messages_update_member ON public.enquiry_messages;
CREATE POLICY enquiry_messages_update_member ON public.enquiry_messages
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.enquiries e
    WHERE e.id = enquiry_id AND public.is_business_member(e.business_id)
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.enquiries e
    WHERE e.id = enquiry_id AND public.is_business_member(e.business_id)
  ));
DROP POLICY IF EXISTS enquiry_messages_delete_member ON public.enquiry_messages;
CREATE POLICY enquiry_messages_delete_member ON public.enquiry_messages
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.enquiries e
    WHERE e.id = enquiry_id AND public.is_business_member(e.business_id)
  ));

ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS order_items_select_member ON public.order_items;
CREATE POLICY order_items_select_member ON public.order_items
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_id AND public.is_business_member(o.business_id)
  ));
DROP POLICY IF EXISTS order_items_insert_member ON public.order_items;
CREATE POLICY order_items_insert_member ON public.order_items
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_id AND public.is_business_member(o.business_id)
  ));
DROP POLICY IF EXISTS order_items_update_member ON public.order_items;
CREATE POLICY order_items_update_member ON public.order_items
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_id AND public.is_business_member(o.business_id)
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_id AND public.is_business_member(o.business_id)
  ));
DROP POLICY IF EXISTS order_items_delete_member ON public.order_items;
CREATE POLICY order_items_delete_member ON public.order_items
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_id AND public.is_business_member(o.business_id)
  ));

ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS invoice_items_select_member ON public.invoice_items;
CREATE POLICY invoice_items_select_member ON public.invoice_items
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.invoices i
    WHERE i.id = invoice_id AND public.is_business_member(i.business_id)
  ));
DROP POLICY IF EXISTS invoice_items_insert_member ON public.invoice_items;
CREATE POLICY invoice_items_insert_member ON public.invoice_items
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.invoices i
    WHERE i.id = invoice_id AND public.is_business_member(i.business_id)
  ));
DROP POLICY IF EXISTS invoice_items_update_member ON public.invoice_items;
CREATE POLICY invoice_items_update_member ON public.invoice_items
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.invoices i
    WHERE i.id = invoice_id AND public.is_business_member(i.business_id)
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.invoices i
    WHERE i.id = invoice_id AND public.is_business_member(i.business_id)
  ));
DROP POLICY IF EXISTS invoice_items_delete_member ON public.invoice_items;
CREATE POLICY invoice_items_delete_member ON public.invoice_items
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.invoices i
    WHERE i.id = invoice_id AND public.is_business_member(i.business_id)
  ));

-- AI conversations and messages are private to their owning user
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ai_conversations_owner_member ON public.ai_conversations;
CREATE POLICY ai_conversations_owner_member ON public.ai_conversations
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND public.is_business_member(business_id));
DROP POLICY IF EXISTS ai_conversations_insert_owner_member ON public.ai_conversations;
CREATE POLICY ai_conversations_insert_owner_member ON public.ai_conversations
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.is_business_member(business_id));
DROP POLICY IF EXISTS ai_conversations_update_owner_member ON public.ai_conversations;
CREATE POLICY ai_conversations_update_owner_member ON public.ai_conversations
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND public.is_business_member(business_id))
  WITH CHECK (user_id = auth.uid() AND public.is_business_member(business_id));
DROP POLICY IF EXISTS ai_conversations_delete_owner_member ON public.ai_conversations;
CREATE POLICY ai_conversations_delete_owner_member ON public.ai_conversations
  FOR DELETE TO authenticated
  USING (user_id = auth.uid() AND public.is_business_member(business_id));

ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ai_messages_select_owner_member ON public.ai_messages;
CREATE POLICY ai_messages_select_owner_member ON public.ai_messages
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.ai_conversations c
    WHERE c.id = conversation_id
      AND c.user_id = auth.uid()
      AND public.is_business_member(c.business_id)
  ));
DROP POLICY IF EXISTS ai_messages_insert_owner_member ON public.ai_messages;
CREATE POLICY ai_messages_insert_owner_member ON public.ai_messages
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.ai_conversations c
    WHERE c.id = conversation_id
      AND c.user_id = auth.uid()
      AND public.is_business_member(c.business_id)
  ));
DROP POLICY IF EXISTS ai_messages_update_owner_member ON public.ai_messages;
CREATE POLICY ai_messages_update_owner_member ON public.ai_messages
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.ai_conversations c
    WHERE c.id = conversation_id
      AND c.user_id = auth.uid()
      AND public.is_business_member(c.business_id)
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.ai_conversations c
    WHERE c.id = conversation_id
      AND c.user_id = auth.uid()
      AND public.is_business_member(c.business_id)
  ));
DROP POLICY IF EXISTS ai_messages_delete_owner_member ON public.ai_messages;
CREATE POLICY ai_messages_delete_owner_member ON public.ai_messages
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.ai_conversations c
    WHERE c.id = conversation_id
      AND c.user_id = auth.uid()
      AND public.is_business_member(c.business_id)
  ));

-- Grants for the authenticated role (PostgREST uses this role with the anon key)
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
