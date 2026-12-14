INSERT INTO public.vip_settings (vip_level, required_members, required_deposit, title)
VALUES
  (0, 0, 0, 'Pemula'),
  (1, 0, 0, 'Asisten Magang'),
  (2, 0, 0, 'Kepala Pemasaran'),
  (3, 0, 0, 'Asisten Manager'),
  (4, 0, 0, 'Supervisor'),
  (5, 0, 0, 'Manager'),
  (6, 0, 0, 'VIP 6'),
  (7, 0, 0, 'VIP 7'),
  (8, 0, 0, 'VIP 8'),
  (9, 0, 0, 'VIP 9'),
  (10, 0, 0, 'VIP 10')
ON CONFLICT (vip_level) DO NOTHING;