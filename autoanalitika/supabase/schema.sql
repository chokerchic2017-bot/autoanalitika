-- =============================================
-- AutoAnalitika.mk Database Schema
-- Run this in Supabase SQL Editor
-- =============================================

-- 1. Profiles table (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  role TEXT NOT NULL DEFAULT 'consumer' CHECK (role IN ('consumer', 'dealer', 'admin')),
  full_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Dealerships table
CREATE TABLE public.dealerships (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  phone TEXT,
  car_count INTEGER DEFAULT 0,
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'starter', 'pro', 'premium')),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Car listings (from dealers + admin manual entry)
CREATE TABLE public.cars (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  dealership_id UUID REFERENCES public.dealerships(id) ON DELETE SET NULL,
  added_by UUID REFERENCES public.profiles(id),
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER NOT NULL,
  mileage INTEGER DEFAULT 0,
  fuel TEXT,
  transmission TEXT,
  body_type TEXT,
  origin TEXT,
  condition TEXT,
  city TEXT,
  list_price NUMERIC NOT NULL,
  purchase_price NUMERIC,
  sale_price NUMERIC,
  status TEXT DEFAULT 'listed' CHECK (status IN ('listed', 'sold')),
  source TEXT DEFAULT 'manual' CHECK (source IN ('manual', 'dealer', 'consumer', 'scraped')),
  date_added DATE DEFAULT CURRENT_DATE,
  date_sold DATE,
  days_on_lot INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Consumer price reports (crowdsourced)
CREATE TABLE public.price_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER NOT NULL,
  mileage INTEGER,
  fuel TEXT,
  reported_price NUMERIC NOT NULL,
  transaction_type TEXT CHECK (transaction_type IN ('bought', 'sold', 'seen')),
  city TEXT,
  reported_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Create indexes for fast queries
CREATE INDEX idx_cars_make_model ON public.cars(make, model);
CREATE INDEX idx_cars_year ON public.cars(year);
CREATE INDEX idx_cars_status ON public.cars(status);
CREATE INDEX idx_cars_source ON public.cars(source);
CREATE INDEX idx_cars_dealership ON public.cars(dealership_id);
CREATE INDEX idx_cars_city ON public.cars(city);

-- 6. Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dealerships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_reports ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read/update their own profile, admins can read all
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Dealerships: owners can manage their own, admins can manage all
CREATE POLICY "Dealers can view own dealership" ON public.dealerships
  FOR SELECT USING (owner_id = auth.uid());
CREATE POLICY "Dealers can update own dealership" ON public.dealerships
  FOR UPDATE USING (owner_id = auth.uid());
CREATE POLICY "Admins can manage all dealerships" ON public.dealerships
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Cars: public read for listed cars, dealers manage own, admins manage all
CREATE POLICY "Anyone can view listed cars" ON public.cars
  FOR SELECT USING (status = 'listed' OR 
    dealership_id IN (SELECT id FROM public.dealerships WHERE owner_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );
CREATE POLICY "Dealers can insert own cars" ON public.cars
  FOR INSERT WITH CHECK (
    dealership_id IN (SELECT id FROM public.dealerships WHERE owner_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );
CREATE POLICY "Dealers can update own cars" ON public.cars
  FOR UPDATE USING (
    dealership_id IN (SELECT id FROM public.dealerships WHERE owner_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );
CREATE POLICY "Dealers can delete own cars" ON public.cars
  FOR DELETE USING (
    dealership_id IN (SELECT id FROM public.dealerships WHERE owner_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Price reports: anyone can insert, admins can view all
CREATE POLICY "Anyone can submit price report" ON public.price_reports
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can view price reports" ON public.price_reports
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- 7. Function: auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, role, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'role', 'consumer'),
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 8. Function: get pricing stats for estimator
CREATE OR REPLACE FUNCTION public.get_price_stats(
  p_make TEXT,
  p_model TEXT,
  p_year_min INTEGER,
  p_year_max INTEGER
)
RETURNS TABLE(
  avg_price NUMERIC,
  min_price NUMERIC,
  max_price NUMERIC,
  count BIGINT,
  avg_sale_price NUMERIC,
  sold_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ROUND(AVG(c.list_price)) as avg_price,
    MIN(c.list_price) as min_price,
    MAX(c.list_price) as max_price,
    COUNT(*) as count,
    ROUND(AVG(c.sale_price)) as avg_sale_price,
    COUNT(c.sale_price) as sold_count
  FROM public.cars c
  WHERE c.make = p_make
    AND c.model = p_model
    AND c.year BETWEEN p_year_min AND p_year_max;
END;
$$ LANGUAGE plpgsql;
