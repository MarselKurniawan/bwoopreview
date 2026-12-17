-- Run as SELECT checks against the deployed shared VIP predicate.
SELECT name, actual = expected AS passed
FROM (VALUES
  ('active unexpired product counts', public.is_vip_product_active('active', 10, now() - interval '1 day', 30), true),
  ('expired product does not count even before profit processing', public.is_vip_product_active('active', 10, now() - interval '31 days', 30), false),
  ('completed product does not count', public.is_vip_product_active('completed', 10, now() - interval '1 day', 30), false),
  ('zero remaining days does not count', public.is_vip_product_active('active', 0, now() - interval '1 day', 30), false),
  ('no product does not count', public.is_vip_product_active(NULL, NULL, NULL, NULL), false),
  ('future product does not count', public.is_vip_product_active('active', 10, now() + interval '1 day', 30), false)
) checks(name, actual, expected);