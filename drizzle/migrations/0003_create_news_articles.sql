CREATE TABLE public.news_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  published_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.news_articles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_articles TO authenticated;
GRANT ALL ON public.news_articles TO service_role;
ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads active news" ON public.news_articles FOR SELECT TO anon, authenticated USING (is_active OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins manage news" ON public.news_articles FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE INDEX news_articles_published_idx ON public.news_articles (published_at DESC, id);
INSERT INTO public.news_articles (title, summary, body, published_at) VALUES
('Pernyataan Komitmen Publik dan Hak Pengguna BWOO','Komitmen BWOO menjaga keamanan dan hak setiap pengguna.','BWOO berkomitmen menjaga keamanan dana, data pribadi, dan transparansi layanan untuk seluruh pengguna.', now() - interval '1 day'),
('BWOO Bersama Indonesia Maju','Merayakan semangat kemerdekaan bersama komunitas BWOO.','BWOO turut merayakan Hari Kemerdekaan dengan program bonus spesial untuk member aktif.', now() - interval '8 days'),
('Seri Smart Watch Terbaru Hadir di Katalog','Smart watch generasi baru kini tersedia di BWOO.','Smart watch terbaru dengan masa sewa fleksibel kini tersedia di tab Smart Watch.', now() - interval '20 days'),
('Tips Memilih Powerbank yang Tepat','Kapasitas, port, dan keamanan yang perlu kamu perhatikan.','Pilih powerbank berdasarkan kapasitas, jumlah port, dan sertifikasi keamanan.', now() - interval '35 days'),
('Earbuds & Speaker: Kategori Baru BWOO','Dua kategori audio baru untuk kamu.','BWOO menambah kategori earbuds dan speaker dengan pilihan harga beragam.', now() - interval '50 days');