
'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Clock3,
  FileText,
  Globe2,
  Landmark,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';

import { supabase } from '@/lib/supabase';
import type { CurrentAffair } from '@/lib/types';
import { categoryOptions } from '@/lib/types';

const icons: Record<string, typeof FileText> = {
  National: FileText,
  International: Globe2,
  Banking: Landmark,
  'Science & Tech': Sparkles,
  Sports: Trophy,
};

const formatDate = (value: string | null) => {
  if (!value) return 'Coming soon';

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
};

const dateKey = (value: string | null) => {
  if (!value) return '';

  const parts = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(value));

  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value ?? '';

  return `${part('year')}-${part('month')}-${part('day')}`;
};

const monthLabel = (value: string) =>
  new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${value}-01T00:00:00`));

export default function PublicHome() {
  const [articles, setArticles] = useState<CurrentAffair[]>([]);
  const [category, setCategory] = useState('All topics');
  const [query, setQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selected, setSelected] = useState<CurrentAffair | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load published articles from the correct Supabase table.
  useEffect(() => {
    let isMounted = true;

    const loadArticles = async () => {
      setLoading(true);
      setError('');

      const { data, error: queryError } = await supabase
        .from('current_affairs_articles')
        .select('*')
        .eq('status', 'published')
        .order('published_at', { ascending: false });

      if (!isMounted) return;

      if (queryError) {
        console.error('Current affairs loading error:', queryError);

        setError(
          'We could not load the latest current affairs. Please refresh and try again.'
        );
        setArticles([]);
      } else {
        setArticles((data as CurrentAffair[]) ?? []);
      }

      setLoading(false);
    };

    void loadArticles();

    return () => {
      isMounted = false;
    };
  }, []);

  // Available archive months.
  const monthOptions = useMemo(() => {
    return Array.from(
      new Set(
        articles
          .map((article) =>
            dateKey(article.published_at).slice(0, 7)
          )
          .filter(Boolean)
      )
    ).sort((a, b) => b.localeCompare(a));
  }, [articles]);

  // Search, category and archive filters.
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();

    return articles.filter((article) => {
      const publishedDate = dateKey(article.published_at);

      const matchesCategory =
        category === 'All topics' || article.category === category;

      const searchableText = [
        article.title,
        article.excerpt,
        article.category,
        article.focus_keyword,
        ...(article.seo_keywords ?? []),
        ...(article.focus_keywords ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const matchesQuery = !term || searchableText.includes(term);
      const matchesDate = !selectedDate || publishedDate === selectedDate;
      const matchesMonth =
        !selectedMonth || publishedDate.startsWith(selectedMonth);

      return (
        matchesCategory &&
        matchesQuery &&
        matchesDate &&
        matchesMonth
      );
    });
  }, [articles, category, query, selectedDate, selectedMonth]);

  const featured =
    filtered.find((article) => article.featured) ?? filtered[0];

  const latest = filtered.filter(
    (article) => article.id !== featured?.id
  );

  const todayLabel = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date());

  const clearFilters = () => {
    setCategory('All topics');
    setQuery('');
    setSelectedDate('');
    setSelectedMonth('');
  };

  return (
    <main className="min-h-screen bg-[#f8fbf9]">
   

     

      <div className="mx-auto max-w-[1240px] px-5 pb-20 pt-10 lg:px-8 lg:pt-14">
        {/* Hero section */}
        <section className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_350px] lg:items-end">
          <div>
            <div className="mb-5 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#16816d]">
              <span className="h-2 w-2 rounded-full bg-[#dda63f]" />
              {todayLabel}
            </div>

            <h1 className="max-w-[760px] font-display text-5xl font-bold tracking-[-0.045em] text-[#12251f] sm:text-6xl lg:text-[74px]">
              Understand the news.
              <br />
              <span className="text-[#16816d]">Own your future.</span>
            </h1>

            <p className="mt-6 max-w-[650px] text-base leading-8 text-[#647a70] sm:text-lg">
              Exam-ready current affairs, distilled for the way you learn.
              Stay informed on the stories shaping India and the world,
              without the noise.
            </p>

            <div className="mt-8 flex flex-wrap gap-3 text-xs font-semibold text-[#527066]">
              <span className="rounded-full border border-[#cbe5d5] bg-white px-4 py-2.5">
                Curated daily
              </span>
              <span className="rounded-full border border-[#cbe5d5] bg-white px-4 py-2.5">
                Built for competitive exams
              </span>
              <span className="rounded-full border border-[#cbe5d5] bg-white px-4 py-2.5">
                No noise, just signal
              </span>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[28px] bg-[#12251f] p-7 text-white shadow-lift">
            <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full border-[28px] border-[#2b9c82]/20" />

            <ShieldCheck
              className="relative mb-12 text-[#dda63f]"
              size={28}
            />

            <p className="relative text-xs font-bold uppercase tracking-[0.2em] text-[#a8cab9]">
              The LearnPath brief
            </p>

            <p className="relative mt-3 font-display text-2xl leading-snug">
              What matters today, made easier to remember tomorrow.
            </p>

            <div className="relative mt-7 grid grid-cols-2 gap-3 border-t border-white/15 pt-5">
              <div>
                <p className="text-2xl font-bold">
                  {loading ? '—' : articles.length}
                </p>
                <p className="mt-1 text-xs text-[#a8cab9]">stories live</p>
              </div>

              <div>
                <p className="text-2xl font-bold">
                  {loading
                    ? '—'
                    : new Set(articles.map((article) => article.category)).size}
                </p>
                <p className="mt-1 text-xs text-[#a8cab9]">exam topics</p>
              </div>
            </div>
          </div>
        </section>

        {/* Category filters */}
        <div className="mt-14 flex items-center gap-2 overflow-x-auto border-b border-[#dce9e1] pb-3">
          {['All topics', ...categoryOptions].map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition ${
                category === item
                  ? 'bg-[#126b5b] text-white'
                  : 'text-[#6b8277] hover:bg-[#e8f4ec] hover:text-[#126b5b]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {/* Date and month archive */}
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#dce9e1] bg-white p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#527066]">
            <CalendarDays size={17} className="text-[#16816d]" />
            Browse the archive
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="flex h-10 items-center gap-2 rounded-xl border border-[#dce9e1] bg-[#fbfdfb] px-3 text-xs font-semibold text-[#789084]">
              Exact date
              <input
                type="date"
                value={selectedDate}
                onChange={(event) => {
                  setSelectedDate(event.target.value);
                  setSelectedMonth('');
                }}
                className="bg-transparent text-sm text-[#284b3c] outline-none"
              />
            </label>

            <label className="flex h-10 items-center gap-2 rounded-xl border border-[#dce9e1] bg-[#fbfdfb] px-3 text-xs font-semibold text-[#789084]">
              Month
              <select
                value={selectedMonth}
                onChange={(event) => {
                  setSelectedMonth(event.target.value);
                  setSelectedDate('');
                }}
                className="bg-transparent text-sm text-[#284b3c] outline-none"
              >
                <option value="">All months</option>
                {monthOptions.map((month) => (
                  <option key={month} value={month}>
                    {monthLabel(month)}
                  </option>
                ))}
              </select>
            </label>

            {(selectedDate || selectedMonth) && (
              <button
                onClick={() => {
                  setSelectedDate('');
                  setSelectedMonth('');
                }}
                className="h-10 rounded-xl px-3 text-xs font-bold text-[#b65b58] hover:bg-[#f8e8e7]"
              >
                Clear archive filter
              </button>
            )}
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="mt-8 rounded-2xl border border-[#f0c8c6] bg-[#fff6f5] px-5 py-4 text-sm text-[#9a3e3c]">
            {error}
            <button
              onClick={() => window.location.reload()}
              className="ml-2 font-bold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading state */}
        {loading ? (
          <div className="mt-9 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_350px]">
            <div className="h-80 animate-pulse rounded-3xl bg-[#e8f2eb]" />
            <div className="h-56 animate-pulse rounded-3xl bg-[#e8f2eb]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-9 rounded-3xl border border-dashed border-[#bcd8c6] bg-white px-6 py-20 text-center">
            <Search className="mx-auto text-[#77a691]" size={30} />

            <h2 className="mt-4 font-display text-3xl font-bold text-[#12251f]">
              No stories found
            </h2>

            <p className="mt-2 text-sm text-[#6b8277]">
              Try another search or choose a different topic.
            </p>

            <button
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-[#126b5b] px-5 py-3 text-sm font-bold text-white"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <section className="mt-9 grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_350px]">
            <div className="space-y-5">
              {/* Featured article */}
              {featured && (
                <article className="group relative overflow-hidden rounded-[28px] bg-[#e1f0e7] p-7 sm:p-9">
                  <div className="absolute right-0 top-0 h-40 w-40 rounded-bl-[80px] bg-[#cbe5d5] transition group-hover:scale-110" />

                  <div className="relative flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-[#126b5b]">
                    <span className="rounded-full bg-[#fff1df] px-3 py-1.5 text-[#b86524]">
                      Featured brief
                    </span>
                    <span>{featured.category}</span>
                  </div>

                  {featured.image_url && (
                    <img
                      src={featured.image_url}
                      alt={featured.image_alt || featured.title}
                      className="relative mt-6 h-56 w-full rounded-2xl object-cover sm:h-72"
                    />
                  )}

                  <button
                    onClick={() => setSelected(featured)}
                    className="relative mt-7 block text-left"
                  >
                    <h2 className="max-w-3xl font-display text-4xl font-bold tracking-[-0.035em] text-[#12251f] transition-colors group-hover:text-[#126b5b] sm:text-5xl">
                      {featured.title}
                    </h2>

                    <p className="mt-5 max-w-2xl text-base leading-8 text-[#4f6e60]">
                      {featured.excerpt}
                    </p>
                  </button>

                  <div className="relative mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#b9d9c3] pt-5">
                    <div className="flex items-center gap-4 text-xs font-semibold text-[#5d7b6c]">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={14} />
                        {formatDate(featured.published_at)}
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 size={14} />
                        {featured.read_time || 1} min read
                      </span>
                    </div>

                    <Link
                      href={`/current-affairs/${featured.slug}`}
                      className="inline-flex items-center gap-2 text-sm font-bold text-[#126b5b]"
                    >
                      Read full brief
                      <ArrowUpRight size={17} />
                    </Link>
                  </div>
                </article>
              )}

              {/* Latest articles */}
              <div className="flex items-end justify-between pt-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#16816d]">
                    The daily desk
                  </p>

                  <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-[#12251f]">
                    Latest current affairs
                  </h2>
                </div>

                <span className="hidden text-xs font-semibold text-[#82958b] sm:block">
                  {filtered.length} stories in view
                </span>
              </div>

              {latest.map((article) => {
                const Icon = icons[article.category] ?? FileText;

                return (
                  <article
                    key={article.id}
                    className="group rounded-2xl border border-[#dce9e1] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#a7cdb5] hover:shadow-soft sm:p-6"
                  >
                    <div className="flex gap-4">
                      <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eef8f1] text-[#16816d] sm:flex">
                        <Icon size={19} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#749083]">
                          <span className="text-[#16816d]">
                            {article.category}
                          </span>
                          <span className="h-1 w-1 rounded-full bg-[#b7cbbf]" />
                          <span>{formatDate(article.published_at)}</span>
                        </div>

                        <button
                          onClick={() => setSelected(article)}
                          className="mt-2 text-left"
                        >
                          <h3 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#19362c] transition-colors group-hover:text-[#126b5b]">
                            {article.title}
                          </h3>
                        </button>

                        <p className="mt-2 line-clamp-2 text-sm leading-7 text-[#70877b]">
                          {article.excerpt}
                        </p>

                        <Link
                          href={`/current-affairs/${article.slug}`}
                          className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#126b5b]"
                        >
                          Open full story
                          <ChevronRight size={15} />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Sidebar */}
            <aside className="space-y-5">
              <div className="rounded-2xl border border-[#dce9e1] bg-white p-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl font-bold text-[#12251f]">
                    Study smarter
                  </h3>
                  <Sparkles size={18} className="text-[#dda63f]" />
                </div>

                <p className="mt-3 text-sm leading-7 text-[#70877b]">
                  Turn today&apos;s headlines into tomorrow&apos;s marks with
                  a simple daily rhythm.
                </p>

                <div className="mt-5 space-y-3">
                  {[
                    ['1', 'Read the brief'],
                    ['2', 'Mark the detail'],
                    ['3', 'Return on Sunday'],
                  ].map(([number, title]) => (
                    <div key={number} className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#e1f0e7] text-xs font-bold text-[#126b5b]">
                        {number}
                      </span>
                      <p className="text-sm font-bold text-[#29493b]">
                        {title}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[#fff6e8] p-6">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b86524]">
                  Quick revision
                </p>

                <h3 className="mt-3 font-display text-2xl font-bold text-[#633914]">
                  Browse by exam topic
                </h3>

                <div className="mt-5 flex flex-wrap gap-2">
                  {categoryOptions.slice(0, 6).map((item) => (
                    <button
                      key={item}
                      onClick={() => setCategory(item)}
                      className="rounded-full border border-[#f1d9b5] bg-white/70 px-3 py-2 text-xs font-semibold text-[#8d5a2b]"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </section>
        )}
      </div>

    

      {/* Article preview modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#10251f]/50 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={() => setSelected(null)}
        >
          <article
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-[28px] bg-white p-7 shadow-lift sm:rounded-[28px] sm:p-10"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#16816d]">
                  <span>{selected.category}</span>
                  <span className="h-1 w-1 rounded-full bg-[#a8c7b5]" />
                  <span>{formatDate(selected.published_at)}</span>
                </div>

                <h2 className="mt-4 font-display text-4xl font-bold tracking-[-0.035em] text-[#12251f] sm:text-5xl">
                  {selected.title}
                </h2>

                {selected.image_url && (
                  <img
                    src={selected.image_url}
                    alt={selected.image_alt || selected.title}
                    className="mt-6 max-h-80 w-full rounded-2xl object-cover"
                  />
                )}
              </div>

              <button
                onClick={() => setSelected(null)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f1f7f3] text-[#557267]"
                aria-label="Close article"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4 border-y border-[#e5eee8] py-4 text-xs font-semibold text-[#789084]">
              <span className="inline-flex items-center gap-1.5">
                <Clock3 size={14} />
                {selected.read_time || 1} min read
              </span>

              <span>By {selected.source || 'LearnPathShala'}</span>
            </div>

            <div className="mt-7 space-y-5 text-[15px] leading-8 text-[#4e695b]">
              {(selected.content || '')
                .split('\n\n')
                .filter(Boolean)
                .map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
            </div>

            <Link
              href={`/current-affairs/${selected.slug}`}
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#126b5b] px-5 py-3 text-sm font-bold text-white"
            >
              Read complete article
              <ArrowUpRight size={16} />
            </Link>
          </article>
        </div>
      )}
    </main>
  );
}
