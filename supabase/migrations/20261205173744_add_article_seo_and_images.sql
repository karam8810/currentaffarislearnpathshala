/*
# Add SEO controls and article image uploads

1. Modified Tables
- `current_affairs.seo_title` stores the search-result title, separate from the reader-facing headline.
- `current_affairs.seo_description` stores the search-result description.
- `current_affairs.focus_keyword` stores the primary phrase used by the SEO checklist.
- `current_affairs.seo_keywords` stores optional supporting phrases as comma-separated text.
- `current_affairs.canonical_url` stores an optional canonical page URL.
- `current_affairs.image_url` stores the public cover-image URL.
- `current_affairs.image_alt` stores descriptive alternative text for accessibility and image search.
- `current_affairs.seo_noindex` controls whether search engines should be asked not to index an item.

2. Storage
- Create or update the public `article-images` bucket.
- Limit uploaded files to 5 MB and JPEG, PNG, or WebP formats.
- Allow readers to view article images.
- Allow signed-in editors to upload, replace, and remove only files inside their own user folder.

3. Security
- Existing public article read policies remain unchanged.
- Existing authenticated article editing policies remain unchanged.
- New article SEO and image fields are included in the authenticated insert/update column grants.
- Storage policies enforce the authenticated user folder for writes; the browser UI is not the security boundary.

4. Important Notes
- The SEO level shown in the editor is calculated from the saved article fields and provides guidance; it does not claim a search-engine ranking.
- Existing articles remain valid and receive empty optional SEO fields until an editor improves them.
- No article content or existing files are deleted by this migration.
*/

ALTER TABLE public.current_affairs
  ADD COLUMN IF NOT EXISTS seo_title text,
  ADD COLUMN IF NOT EXISTS seo_description text,
  ADD COLUMN IF NOT EXISTS focus_keyword text,
  ADD COLUMN IF NOT EXISTS seo_keywords text,
  ADD COLUMN IF NOT EXISTS canonical_url text,
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS image_alt text,
  ADD COLUMN IF NOT EXISTS seo_noindex boolean NOT NULL DEFAULT false;

GRANT INSERT (title, slug, excerpt, content, category, source, status, featured, read_time, published_at, seo_title, seo_description, focus_keyword, seo_keywords, canonical_url, image_url, image_alt, seo_noindex)
  ON public.current_affairs TO authenticated;
GRANT UPDATE (title, slug, excerpt, content, category, source, status, featured, read_time, published_at, seo_title, seo_description, focus_keyword, seo_keywords, canonical_url, image_url, image_alt, seo_noindex)
  ON public.current_affairs TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'article-images',
  'article-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']::text[];

DROP POLICY IF EXISTS "Public can view article images" ON storage.objects;
CREATE POLICY "Public can view article images"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'article-images');

DROP POLICY IF EXISTS "Editors can upload article images" ON storage.objects;
CREATE POLICY "Editors can upload article images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'article-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Editors can update article images" ON storage.objects;
CREATE POLICY "Editors can update article images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'article-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'article-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Editors can delete article images" ON storage.objects;
CREATE POLICY "Editors can delete article images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'article-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );