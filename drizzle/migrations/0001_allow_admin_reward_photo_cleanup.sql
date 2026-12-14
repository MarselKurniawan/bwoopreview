CREATE POLICY "Admins can select product images"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'product-images' AND public.has_role((select auth.uid()), 'admin'));