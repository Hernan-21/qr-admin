-- SQL para crear la tabla de Códigos QR en Supabase
CREATE TABLE IF NOT EXISTS public.qr_codes (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  target_url TEXT DEFAULT '',
  status TEXT DEFAULT 'preparing',
  project TEXT DEFAULT 'Hologramas',
  notes TEXT DEFAULT '',
  click_count INT DEFAULT 0,
  last_clicked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Habilitar Row Level Security (RLS) y permitir lectura/escritura pública para esta tabla
ALTER TABLE public.qr_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir lectura pública de QR codes" ON public.qr_codes;
CREATE POLICY "Permitir lectura pública de QR codes" 
  ON public.qr_codes FOR SELECT 
  USING (true);

DROP POLICY IF EXISTS "Permitir inserción y modificación de QR codes" ON public.qr_codes;
CREATE POLICY "Permitir inserción y modificación de QR codes" 
  ON public.qr_codes FOR ALL 
  USING (true) 
  WITH CHECK (true);

-- Habilitar réplica en tiempo real (Supabase Realtime)
ALTER PUBLICATION supabase_realtime ADD TABLE public.qr_codes;
