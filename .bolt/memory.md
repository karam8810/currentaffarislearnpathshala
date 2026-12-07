# Project memory

## Product intent & audience

- LearnPathShala: a current-affairs platform for exam-prep learners (national, international, banking, science, sports, culture categories suggest competitive-exam study audience).
- Two experiences: public reader-facing site and a protected editorial desk (admin) at `/admin` for content staff.

## Brand personality & voice

- Editorial/news outlet feel; informative and trustworthy tone (inferred).

## Visual design & UX direction

- Public homepage modeled on a user-provided reference design; distinctive, production-quality look (not cookie-cutter).
- Key public features: search, topic filters, featured story section, article reading modal, and an archive bar (date-wise + month-wise) placed directly below the topic chips.
- Archive UX: exact-date picker plus month dropdown generated from published stories (newest first); selecting one clears the other; a "Clear archive filter" button appears when a filter is active.
- Categories: National, International, Banking, Science, Sports, Culture, other.
- Stack: Tailwind + shadcn/ui, lucide-react icons (lucide for logos).

## Decisions, constraints & rationale

- Next.js (App Router) with `"use client"` on components using hooks.
- Auth: email/password sign-in gating the editorial desk; public read access unauthenticated.
- Editorial capabilities: create, edit, delete, publish/unpublish (draft vs published), feature, search articles.
- Dashboard stats: published stories, drafts, featured articles, topics.
- Data persistence: Supabase (public/client connection via env file). Env vars are required for the production build to pass.
- Archive filtering: date filters anchored to India time (IST) to prevent stories shifting days; month list derives dynamically from published articles so new months appear automatically.
- Starter current-affairs content seeded in the data store (currently all dated the same day, so only one month shows).
- No extra UI/icon/theme packages beyond the default stack unless required.

## Open questions & assumptions

- Role-based admin permissions, image uploads, PDF management, quizzes, and analytics suggested as future enhancements — not yet built.
- Editorial user management flow is undefined.
- Project files (including `.env`) have previously reverted to starter state; restored once — treat missing env/config as a known failure mode.