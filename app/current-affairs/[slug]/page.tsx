
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Share2,
} from 'lucide-react';
import { notFound } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import DOMPurify from 'isomorphic-dompurify';

import type { CurrentAffair } from '@/lib/types';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: {
    slug: string;
  };
};

const SITE_URL = 'https://current.learnpathshala.com';

const DEFAULT_DESCRIPTION =
  'Read the latest current affairs and exam-focused news on LearnPathShala.';

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function formatDate(value: string | null | undefined): string {
  if (!value) return 'Coming soon';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Coming soon';

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

function normalizeKeywords(
  value: string[] | string | null | undefined
): string[] {
  const values = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',')
      : [];

  return Array.from(
    new Set(
      values
        .map((item) => item.trim())
        .filter(Boolean)
    )
  );
}

function getCanonicalUrl(article: CurrentAffair): string {
  const canonical = article.canonical_url?.trim();

  if (canonical) {
    try {
      const url = new URL(canonical);

      if (url.protocol === 'https:' || url.protocol === 'http:') {
        return url.toString();
      }
    } catch {
      // Use the default canonical URL below.
    }
  }

  return `${SITE_URL}/current-affairs/${encodeURIComponent(article.slug)}`;
}

// --------------------------------------------------
// SUPABASE
// --------------------------------------------------

function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    console.error('Supabase environment variables are missing.');
    return null;
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

async function getArticle(
  slug: string
): Promise<CurrentAffair | null> {
  const supabase = getSupabaseClient();

  if (!supabase || !slug) return null;

  const { data, error } = await supabase
    .from('current_affairs_articles')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (error) {
    console.error('Article fetching error:', error.message);
    return null;
  }

  return data as CurrentAffair | null;
}

// --------------------------------------------------
// ARTICLE CONTENT
// --------------------------------------------------

// Convert old plain-text content into HTML.
// Existing rich-text HTML keeps its formatting.
function prepareArticleHtml(content: string): string {
  const trimmedContent = content.trim();

  if (!trimmedContent) return '';

  const hasHtml = /<\/?[a-z][\s\S]*>/i.test(trimmedContent);

  if (hasHtml) return trimmedContent;

  return trimmedContent
    .split(/\n\s*\n/)
    .map((paragraph) => {
      const escaped = paragraph
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\n/g, '<br>');

      return `<p>${escaped}</p>`;
    })
    .join('');
}

// Sanitize HTML before rendering it.
function sanitizeArticleContent(content: string): string {
  const html = prepareArticleHtml(content);

  if (!html) return '';

  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p',
      'br',
      'h2',
      'h3',
      'h4',
      'strong',
      'b',
      'em',
      'i',
      'u',
      's',
      'ul',
      'ol',
      'li',
      'blockquote',
      'a',
      'img',
      'figure',
      'figcaption',
      'hr',
    ],

    ALLOWED_ATTR: [
      'href',
      'title',
      'target',
      'rel',
      'src',
      'alt',
      'width',
      'height',
      'loading',
    ],

    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  });
}

// --------------------------------------------------
// SEO METADATA
// --------------------------------------------------

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const article = await getArticle(params.slug);

  if (!article) {
    return {
      title: 'Current Affairs | LearnPathShala',
      description: DEFAULT_DESCRIPTION,
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const title =
    article.seo_title?.trim() || article.title;

  const description =
    article.seo_description?.trim() ||
    article.excerpt?.trim() ||
    DEFAULT_DESCRIPTION;

  const keywords = Array.from(
    new Set([
      ...normalizeKeywords(article.focus_keywords),
      ...normalizeKeywords(article.seo_keywords),
      ...normalizeKeywords(article.focus_keyword),
    ])
  );

  const canonicalUrl = getCanonicalUrl(article);

  const image = article.image_url
    ? [
        {
          url: article.image_url,
          alt: article.image_alt || article.title,
        },
      ]
    : undefined;

  return {
    title,
    description,
    keywords: keywords.length ? keywords : undefined,

    alternates: {
      canonical: canonicalUrl,
    },

    robots: article.seo_noindex
      ? {
          index: false,
          follow: false,
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
          },
        },

    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'LearnPathShala',
      type: 'article',
      publishedTime: article.published_at || undefined,
      authors: article.source ? [article.source] : undefined,
      images: image,
    },

    twitter: {
      card: article.image_url
        ? 'summary_large_image'
        : 'summary',
      title,
      description,
      images: article.image_url
        ? [article.image_url]
        : undefined,
    },
  };
}

// --------------------------------------------------
// ARTICLE PAGE
// --------------------------------------------------

export default async function CurrentAffairDetail({
  params,
}: PageProps) {
  const article = await getArticle(params.slug);

  if (!article) {
    notFound();
  }

  const safeContent = sanitizeArticleContent(
    article.content || ''
  );

  const articleUrl = getCanonicalUrl(article);

  const relatedKeywords = Array.from(
    new Set([
      ...normalizeKeywords(article.focus_keyword),
      ...normalizeKeywords(article.focus_keywords),
      ...normalizeKeywords(article.seo_keywords),
    ])
  );

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `${article.title} ${articleUrl}`
  )}`;

  return (
    <main className="min-h-screen bg-[#f8fbf9]">
      <div className="mx-auto max-w-[1100px] px-5 pb-20 pt-8 lg:px-8 lg:pt-12">

        {/* Back navigation */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#126b5b] hover:underline"
        >
          <ArrowLeft size={16} />
          Back to current affairs
        </Link>

        <article className="mt-10">

          {/* Article heading */}
          <div className="max-w-4xl">
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-[#16816d]">
              <span className="rounded-full bg-[#e1f0e7] px-3 py-1.5">
                {article.category || 'Current Affairs'}
              </span>

              <span>
                {formatDate(article.published_at)}
              </span>
            </div>

            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-[-0.045em] text-[#12251f] sm:text-5xl lg:text-[64px]">
              {article.title}
            </h1>

            {article.excerpt && (
              <p className="mt-7 max-w-3xl text-lg leading-8 text-[#647a70]">
                {article.excerpt}
              </p>
            )}

            {/* Article information */}
            <div className="mt-7 flex flex-wrap items-center gap-5 border-y border-[#dce9e1] py-4 text-xs font-semibold text-[#789084]">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={15} />
                {formatDate(article.published_at)}
              </span>

              <span className="inline-flex items-center gap-1.5">
                <Clock3 size={15} />
                {article.read_time || 1} min read
              </span>

              <span>
                By {article.source || 'LearnPathShala'}
              </span>
            </div>
          </div>

          {/* Featured image */}
          {article.image_url && (
            <figure className="mt-10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={article.image_url}
                alt={article.image_alt || article.title}
                loading="eager"
                fetchPriority="high"
                className="max-h-[560px] w-full rounded-[28px] object-cover shadow-soft"
              />

              {article.image_alt && (
                <figcaption className="mt-3 text-center text-xs text-[#82958b]">
                  {article.image_alt}
                </figcaption>
              )}
            </figure>
          )}

          {/* Article content and sidebar */}
          <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_260px]">

            {/* Article body */}
            <div className="min-w-0 max-w-3xl">
              {safeContent ? (
                <div
                  className="article-content"
                  dangerouslySetInnerHTML={{
                    __html: safeContent,
                  }}
                />
              ) : (
                <p className="text-[17px] leading-9 text-[#405f50]">
                  Article content will be updated soon.
                </p>
              )}

              {/* Related keywords */}
              {relatedKeywords.length > 0 && (
                <div className="mt-10 border-t border-[#dce9e1] pt-6">
                  <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-[#789084]">
                    Related topics
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {relatedKeywords.map((keyword) => (
                      <span
                        key={keyword}
                        className="rounded-full border border-[#dce9e1] bg-white px-3 py-2 text-xs font-semibold text-[#527066]"
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Share article */}
              <div className="mt-8 border-t border-[#dce9e1] pt-6">
                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#e1f0e7] px-4 py-3 text-sm font-bold text-[#126b5b] transition hover:bg-[#d4eadc]"
                >
                  <Share2 size={16} />
                  Share this brief
                </a>
              </div>
            </div>

            {/* Exam sidebar */}
            <aside className="h-fit rounded-2xl border border-[#dce9e1] bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#16816d]">
                Exam lens
              </p>

              <h2 className="mt-3 font-display text-2xl font-bold text-[#12251f]">
                Read for the takeaway
              </h2>

              <p className="mt-3 text-sm leading-7 text-[#70877b]">
                Focus on the people, institutions, dates, and numbers
                in this brief. These details often become the questions
                worth revising.
              </p>

              <Link
                href="/"
                className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-[#126b5b]"
              >
                Browse more stories
                <ArrowUpRight size={14} />
              </Link>

              <div className="mt-6 border-t border-[#e5eee8] pt-5">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#789084]">
                  Practice what you learned
                </p>

                <Link
                  href="/quiz"
                  className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-[#126b5b] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#0e574a]"
                >
                  Take a quiz
                  <ArrowUpRight size={15} className="ml-2" />
                </Link>
              </div>
            </aside>

          </div>
        </article>
      </div>
    </main>
  );
}
