-- Create storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES 
  ('profile-photos', 'profile-photos', true),
  ('proof-documents', 'proof-documents', false),
  ('face-images', 'face-images', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for profile-photos
CREATE POLICY "Anyone can view profile photos"
ON storage.objects FOR SELECT
USING (bucket_id = 'profile-photos');

CREATE POLICY "Users can upload own profile photo"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'profile-photos' AND 
  (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can update own profile photo"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'profile-photos' AND 
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Storage policies for proof-documents
CREATE POLICY "Users can view own proof documents"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'proof-documents' AND 
  (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Admin can view all proof documents"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'proof-documents' AND 
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Users can upload proof documents"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'proof-documents' AND 
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Storage policies for face-images
CREATE POLICY "Users can manage own face images"
ON storage.objects FOR ALL
USING (
  bucket_id = 'face-images' AND 
  (storage.foldername(name))[1] = auth.uid()::text
);
