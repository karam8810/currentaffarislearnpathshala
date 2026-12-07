/*
# Support multiple focus keywords

1. Modified Tables
- `current_affairs.focus_keywords` stores multiple primary search phrases as comma-separated text.
- Existing `focus_keyword` values remain unchanged for backwards compatibility.

2. Security
- Add the new field to authenticated insert and update column grants.
- Public visitors can read the field only through published article rows, consistent with the existing article policy.

3. Important Notes
- Editors can enter several phrases separated by commas.
- The SEO checklist evaluates every entered focus phrase and passes when at least one phrase is used naturally in the title, slug, and body.
- No existing article content is removed or rewritten.
*/

ALTER TABLE public.current_affairs
  ADD COLUMN IF NOT EXISTS focus_keywords text;

GRANT INSERT (title, slug, excerpt, content, category, source, status, featured, read_time, published_at, seo_title, seo_description, focus_keyword, focus_keywords, seo_keywords, canonical_url, image_url, image_alt, seo_noindex)
  ON public.current_affairs TO authenticated;
GRANT UPDATE (title, slug, excerpt, content, category, source, status, featured, read_time, published_at, seo_title, seo_description, focus_keyword, focus_keywords, seo_keywords, canonical_url, image_url, image_alt, seo_noindex)
  ON public.current_affairs TO authenticated;