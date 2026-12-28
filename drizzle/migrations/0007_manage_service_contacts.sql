CREATE TABLE public.service_contacts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 label text NOT NULL CHECK (char_length(btrim(label)) BETWEEN 1 AND 60),
 phone text NOT NULL CHECK (phone ~ '^[1-9][0-9]{7,14}$'),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.service_contacts TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.service_contacts TO authenticated;
GRANT ALL ON public.service_contacts TO service_role;
ALTER TABLE public.service_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service contacts are public" ON public.service_contacts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins add service contacts" ON public.service_contacts FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update service contacts" ON public.service_contacts FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete service contacts" ON public.service_contacts FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE INDEX service_contacts_created_at_id_idx ON public.service_contacts (created_at, id);
INSERT INTO public.service_contacts (label, phone) VALUES ('WhatsApp CS', '447529467172');