'use client';

import Link from 'next/link';
import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowUpRight, BookOpen, Bold, Check, CheckCircle2, CircleDashed, ClipboardList, FilePenLine, FileText, Filter, Gauge, Globe2, Heading2, ImagePlus, Italic, LayoutDashboard, Link2, List, ListOrdered, LogOut, Pencil, Plus, Quote, Redo, Search, Send, Sparkles, Trash2, Underline, Undo, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import  QuizManager  from '@/components/quiz-manager';
import type { Session } from '@supabase/supabase-js';
import type { ArticleStatus, CurrentAffair } from '@/lib/types';
import { categoryOptions } from '@/lib/types';

type View = 'overview' | 'articles' | 'drafts' | 'quizzes';
type AuthMode = 'signin' | 'signup';
type Form = { title: string; slug: string; excerpt: string; content: string; category: string; source: string; status: ArticleStatus; featured: boolean; read_time: number; published_at: string; seo_title: string; seo_description: string; focus_keywords: string; seo_keywords: string; canonical_url: string; image_url: string; image_alt: string; seo_noindex: boolean };
const blankForm = (): Form => ({ title: '', slug: '', excerpt: '', content: '', category: 'National', source: 'LearnPathShala Editorial Desk', status: 'draft', featured: false, read_time: 4, published_at: new Date().toISOString().slice(0, 16), seo_title: '', seo_description: '', focus_keywords: '', seo_keywords: '', canonical_url: '', image_url: '', image_alt: '', seo_noindex: false });
const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const dateLabel = (value: string | null) => value ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value)) : 'Unscheduled';

export default function AdminPanel() {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [articles, setArticles] = useState<CurrentAffair[]>([]);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<View>('overview');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | ArticleStatus>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(blankForm());
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState('');
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authMessage, setAuthMessage] = useState('');

  useEffect(() => {
    let active = true;
    const init = async () => { const { data } = await supabase.auth.getSession(); if (active) { setSession(data.session); setCheckingAuth(false); } };
    void init();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

useEffect(() => {
  if (!session) {
    setArticles([]);
    return;
  }

  const loadArticles = async () => {
    setLoading(true);
    setError('');

    const { data, error: queryError } = await supabase
      .from('current_affairs_articles')
      .select('*')
      .order('updated_at', { ascending: false });

    if (queryError) {
      console.error('Load articles error:', queryError);
      setError('We could not load the editorial desk. Please try again.');
    } else {
      setArticles((data as CurrentAffair[]) ?? []);
    }

    setLoading(false);
  };

  void loadArticles();
}, [session]);

  const drafts = articles.filter((article) => article.status === 'draft').length;
  const published = articles.filter((article) => article.status === 'published').length;
  const featured = articles.filter((article) => article.featured).length;
  const visible = useMemo(() => articles.filter((article) => {
    const term = search.trim().toLowerCase();
    return (view !== 'drafts' || article.status === 'draft') && (status === 'all' || article.status === status) && (!term || [article.title, article.excerpt, article.category].join(' ').toLowerCase().includes(term));
  }), [articles, search, status, view]);

  const patchForm = (patch: Partial<Form>) => setForm((current) => ({ ...current, ...patch }));
  const openNew = () => { setEditingId(null); setForm(blankForm()); setEditorOpen(true); setError(''); };
  const openEdit = (article: CurrentAffair) => {
  setEditingId(article.id);

  setForm({
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt ?? '',
    content: article.content,
    category: article.category,
    source: article.source ?? 'LearnPathShala Editorial Desk',
    status: article.status,
    featured: article.featured,
    read_time: article.read_time,

    published_at: article.published_at
      ? new Date(article.published_at).toISOString().slice(0, 16)
      : '',

    seo_title: article.seo_title ?? '',
    seo_description: article.seo_description ?? '',

    focus_keywords: Array.isArray(article.focus_keywords)
      ? article.focus_keywords.join(', ')
      : article.focus_keyword ?? '',

    seo_keywords: Array.isArray(article.seo_keywords)
      ? article.seo_keywords.join(', ')
      : '',

    canonical_url: article.canonical_url ?? '',
    image_url: article.image_url ?? '',
    image_alt: article.image_alt ?? '',
    seo_noindex: article.seo_noindex ?? false,
  });

  setEditorOpen(true);
  setError('');
};
  const refresh = async () => {
  const { data, error: refreshError } = await supabase
    .from('current_affairs_articles')
    .select('*')
    .order('updated_at', { ascending: false });

  if (refreshError) {
    console.error('Refresh articles error:', refreshError);
    setError('Could not refresh articles.');
    return;
  }

  setArticles((data as CurrentAffair[]) ?? []);
};

const save = async (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();

  if (
    !form.title.trim() ||
    !form.excerpt.trim() ||
    !form.content.trim()
  ) {
    setError('Add a headline, summary, and article body before saving.');
    return;
  }

  setSaving(true);
  setError('');

  const focusKeywords = form.focus_keywords
    .split(',')
    .map((keyword) => keyword.trim())
    .filter(Boolean);

  const seoKeywords = form.seo_keywords
    .split(',')
    .map((keyword) => keyword.trim())
    .filter(Boolean);

  const payload = {
    title: form.title.trim(),
    slug: slugify(form.slug || form.title),
    excerpt: form.excerpt.trim(),
    content: form.content.trim(),
    category: form.category,
    source: form.source.trim() || 'LearnPathShala Editorial Desk',

    status: form.status,
    featured: form.featured,

    read_time: Math.max(
      1,
      Math.min(60, Number(form.read_time) || 4)
    ),

    published_at:
      form.status === 'published'
        ? form.published_at
          ? new Date(form.published_at).toISOString()
          : new Date().toISOString()
        : null,

    seo_title: form.seo_title.trim() || null,
    seo_description: form.seo_description.trim() || null,

    focus_keyword: focusKeywords[0] || null,
    focus_keywords: focusKeywords,
    seo_keywords: seoKeywords,

    canonical_url: form.canonical_url.trim() || null,
    image_url: form.image_url.trim() || null,
    image_alt: form.image_alt.trim() || null,

    seo_noindex: form.seo_noindex,
  };

  const result = editingId
    ? await supabase
        .from('current_affairs_articles')
        .update(payload)
        .eq('id', editingId)
    : await supabase
        .from('current_affairs_articles')
        .insert(payload);

  if (result.error) {
    console.error('Save article error:', result.error);
    setError(result.error.message || 'We could not save that story.');
  } else {
    await refresh();
    setEditorOpen(false);
  }

  setSaving(false);
};

const remove = async (article: CurrentAffair) => {
  const confirmed = window.confirm(
    `Delete "${article.title}"? This cannot be undone.`
  );

  if (!confirmed) return;

  const { error: deleteError } = await supabase
    .from('current_affairs_articles')
    .delete()
    .eq('id', article.id);

  if (deleteError) {
    console.error('Delete article error:', deleteError);
    setError(deleteError.message || 'We could not delete that story.');
    return;
  }

  setArticles((current) =>
    current.filter((item) => item.id !== article.id)
  );
};
  const uploadImage = async (file: File) => {
    if (!session) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { setError('Choose a JPEG, PNG, or WebP image smaller than 5 MB.'); return; }
    setUploadingImage(true); setError('');
    const path = `${session.user.id}/${crypto.randomUUID()}-${slugify(file.name.replace(/\\.[^/.]+$/, ''))}`;
    const { error: uploadError } = await supabase.storage.from('article-images').upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type });
    if (uploadError) setError('We could not upload that image. Please try another file.');
    else { const { data } = supabase.storage.from('article-images').getPublicUrl(path); patchForm({ image_url: data.publicUrl, image_alt: form.image_alt || form.title }); }
    setUploadingImage(false);
  };

const uploadInlineImage = async (file: File): Promise<string | null> => {
  if (!session) return null;

  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  ) {
    setError('Choose a JPEG, PNG, or WebP image smaller than 5 MB.');
    return null;
  }

  setUploadingImage(true);
  setError('');

  try {
    const extension = file.name.split('.').pop() || 'jpg';
    const path = `${session.user.id}/${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from('article-images')
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      console.error('Inline image upload error:', uploadError);
      setError('Could not upload the article image.');
      return null;
    }

    const { data } = supabase.storage
      .from('article-images')
      .getPublicUrl(path);

    return data.publicUrl;
  } catch (err) {
    console.error(err);
    setError('Something went wrong while uploading the image.');
    return null;
  } finally {
    setUploadingImage(false);
  }
};

  const authenticate = async (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); setAuthError(''); setAuthMessage(''); const result = authMode === 'signin' ? await supabase.auth.signInWithPassword({ email: email.trim(), password }) : await supabase.auth.signUp({ email: email.trim(), password }); if (result.error) setAuthError(authMode === 'signin' ? 'Those details did not work. Please check them and try again.' : 'We could not create that account. Please try another email.'); else if (authMode === 'signup' && !result.data.session) { setAuthMode('signin'); setAuthMessage('Your account is ready. Sign in to open the editorial desk.'); } };

  if (checkingAuth) return <div className="flex min-h-screen items-center justify-center bg-[#f4f9f5] text-sm font-semibold text-[#527066]">Loading your editorial desk...</div>;
  if (!session) return <AuthScreen mode={authMode} setMode={setAuthMode} email={email} setEmail={setEmail} password={password} setPassword={setPassword} error={authError} message={authMessage} onSubmit={authenticate} />;

  return <main className="min-h-screen bg-[#f5f9f6] text-[#12251f]"><div className="flex min-h-screen"><aside className="hidden w-[248px] shrink-0 flex-col bg-[#12251f] text-white lg:flex"><div className="flex h-[76px] items-center border-b border-white/10 px-6"><Link href="/" className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2b9c82]"><BookOpen size={19} /></span><span className="font-display text-xl font-bold">LearnPathShala</span></Link></div><div className="px-4 pt-9"><p className="px-3 text-[10px] font-bold uppercase tracking-[0.22em] text-[#8fb6a5]">Workspace</p><nav className="mt-3 space-y-1"><NavButton icon={LayoutDashboard} active={view === 'overview'} label="Overview" onClick={() => setView('overview')} /><NavButton icon={FileText} active={view === 'articles'} label="All articles" count={articles.length} onClick={() => { setView('articles'); setStatus('all'); }} /><NavButton icon={CircleDashed} active={view === 'drafts'} label="Drafts" count={drafts} onClick={() => { setView('drafts'); setStatus('all'); }} /><NavButton icon={ClipboardList} active={view === 'quizzes'} label="Quizzes" onClick={() => setView('quizzes')} /></nav></div><div className="mt-auto p-4"><div className="rounded-2xl bg-white/10 p-4"><Sparkles size={18} className="text-[#dda63f]" /><p className="mt-3 text-sm font-semibold">Keep the desk fresh</p><p className="mt-1 text-xs leading-5 text-[#a9c4b6]">A consistent publishing rhythm builds a stronger learning habit.</p></div><button onClick={() => void supabase.auth.signOut()} className="mt-4 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-[#b6cec1] hover:bg-white/10 hover:text-white"><LogOut size={17} /> Sign out</button></div></aside><div className="min-w-0 flex-1"><header className="flex min-h-[76px] items-center justify-between border-b border-[#dce9e1] bg-white px-5 sm:px-8"><div><div className="flex items-center gap-2 text-xs font-semibold text-[#789084] lg:hidden"><BookOpen size={16} className="text-[#16816d]" /> LearnPathShala</div><h1 className="mt-1 font-display text-2xl font-bold tracking-[-0.02em] sm:text-3xl">{view === 'overview' ? 'Good morning, editor.' : view === 'drafts' ? 'Drafts in progress' : view === 'quizzes' ? 'Quiz studio' : 'All articles'}</h1></div><div className="flex items-center gap-4"><Link href="/" className="hidden items-center gap-1 text-xs font-bold text-[#5c796c] sm:flex">View site <ArrowUpRight size={14} /></Link><div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e1f0e7] text-sm font-bold text-[#126b5b]">{session.user.email?.slice(0, 1).toUpperCase()}</div></div></header><div className="mx-auto max-w-[1320px] px-5 py-7 sm:px-8 sm:py-9"><div className="mb-6 flex gap-2 overflow-x-auto lg:hidden">{[['overview', 'Overview'], ['articles', 'Articles'], ['drafts', 'Drafts'], ['quizzes', 'Quizzes']].map(([value, label]) => <button key={value} onClick={() => setView(value as View)} className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold ${view === value ? 'bg-[#126b5b] text-white' : 'bg-white text-[#627a6e]'}`}>{label}</button>)}</div>{view === 'overview' && <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Stat label="Published stories" value={published} detail="Visible to readers" icon={Globe2} /><Stat label="Drafts" value={drafts} detail="Waiting for your edit" icon={FilePenLine} /><Stat label="Featured briefs" value={featured} detail="On the public homepage" icon={Sparkles} /><Stat label="Active topics" value={new Set(articles.map((article) => article.category)).size} detail="Across your desk" icon={FileText} /></div>}{view !== 'quizzes' && <><div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#16816d]">Content library</p><p className="mt-1 text-sm text-[#71877c]">Create, shape, and publish the stories your readers need.</p></div><button onClick={openNew} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#126b5b] px-4 py-3 text-sm font-bold text-white shadow-[0_8px_18px_rgba(18,107,91,0.18)]"><Plus size={17} /> New article</button></div>{error && <div className="mb-5 rounded-xl border border-[#f0c8c6] bg-[#fff6f5] px-4 py-3 text-sm text-[#9a3e3c]">{error}</div>}<section className="overflow-hidden rounded-2xl border border-[#dce9e1] bg-white shadow-soft"><div className="flex flex-col gap-4 border-b border-[#e5eee8] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"><div className="flex items-center gap-2"><label className="flex h-10 items-center gap-2 rounded-lg border border-[#dce9e1] bg-[#fbfdfb] px-3 text-[#82958b]"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search articles" className="w-36 bg-transparent text-sm outline-none placeholder:text-[#9aac9f] sm:w-52" /></label><div className="relative"><select value={status} onChange={(event) => setStatus(event.target.value as 'all' | ArticleStatus)} className="h-10 appearance-none rounded-lg border border-[#dce9e1] bg-white pl-9 pr-8 text-xs font-semibold text-[#5d7669] outline-none"><option value="all">All statuses</option><option value="published">Published</option><option value="draft">Drafts</option></select><Filter size={14} className="pointer-events-none absolute left-3 top-3 text-[#82958b]" /></div></div><p className="text-xs font-semibold text-[#8a9d93]">{visible.length} {visible.length === 1 ? 'article' : 'articles'}</p></div>{loading ? <div className="space-y-3 p-6"><div className="h-14 animate-pulse rounded-xl bg-[#edf5ef]" /><div className="h-14 animate-pulse rounded-xl bg-[#edf5ef]" /></div> : visible.length === 0 ? <div className="px-6 py-16 text-center"><FileText className="mx-auto text-[#9eb9aa]" size={30} /><h2 className="mt-3 font-display text-2xl font-bold text-[#26493a]">Nothing here yet</h2><p className="mt-1 text-sm text-[#82958b]">Create an article or adjust your filters.</p></div> : <div className="divide-y divide-[#edf3ee]">{visible.map((article) => <ArticleRow key={article.id} article={article} edit={() => openEdit(article)} remove={() => void remove(article)} />)}</div>}</section></>}{view === 'quizzes' && <QuizManager />}</div></div></div>{editorOpen && <Editor form={form} change={patchForm} editing={Boolean(editingId)} saving={saving} uploading={uploadingImage} uploadImage={uploadImage} uploadInlineImage={uploadInlineImage} close={() => setEditorOpen(false)} submit={save} />}</main>;
}

function NavButton({ icon: Icon, active, label, count, onClick }: { icon: typeof LayoutDashboard; active: boolean; label: string; count?: number; onClick: () => void }) { return <button onClick={onClick} className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold ${active ? 'bg-[#2b9c82] text-white' : 'text-[#b6cec1] hover:bg-white/10 hover:text-white'}`}><span className="flex items-center gap-3"><Icon size={17} />{label}</span>{count !== undefined && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px]">{count}</span>}</button>; }
function Stat({ label, value, detail, icon: Icon }: { label: string; value: number; detail: string; icon: typeof Globe2 }) { return <div className="rounded-2xl border border-[#dce9e1] bg-white p-5 shadow-soft"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e1f0e7] text-[#126b5b]"><Icon size={18} /></span><p className="mt-5 text-3xl font-bold tracking-[-0.04em] text-[#1b3d30]">{value}</p><p className="mt-1 text-sm font-semibold text-[#516c5f]">{label}</p><p className="mt-2 text-xs text-[#8a9d93]">{detail}</p></div>; }
function ArticleRow({ article, edit, remove }: { article: CurrentAffair; edit: () => void; remove: () => void }) { return <div className="flex flex-col gap-4 px-5 py-5 transition hover:bg-[#fbfdfb] sm:flex-row sm:items-center sm:px-6"><div className="flex min-w-0 flex-1 items-start gap-4"><span className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${article.status === 'published' ? 'bg-[#e1f0e7] text-[#126b5b]' : 'bg-[#fff1df] text-[#b86524]'}`}>{article.status === 'published' ? <Send size={17} /> : <FilePenLine size={17} />}</span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8a9d93]"><span>{article.category}</span><span className="h-1 w-1 rounded-full bg-[#bfd0c5]" /><span>{dateLabel(article.published_at)}</span></div><h3 className="mt-1 truncate text-sm font-bold text-[#284b3c] sm:max-w-[520px]">{article.title}</h3><p className="mt-1 line-clamp-1 text-xs text-[#8a9d93]">{article.excerpt}</p></div></div><div className="flex items-center justify-between gap-4 sm:justify-end"><span className={`rounded-full px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] ${article.status === 'published' ? 'bg-[#e9f6ed] text-[#24765c]' : 'bg-[#fff5e5] text-[#a76027]'}`}>{article.status}</span><span className="text-xs text-[#8a9d93]">{article.read_time} min</span><button onClick={edit} className="rounded-lg p-2 text-[#789084] hover:bg-[#e1f0e7] hover:text-[#126b5b]" aria-label={`Edit ${article.title}`}><Pencil size={16} /></button><button onClick={remove} className="rounded-lg p-2 text-[#789084] hover:bg-[#f8e8e7] hover:text-[#b65b58]" aria-label={`Delete ${article.title}`}><Trash2 size={16} /></button></div></div>; }
function AuthScreen({ mode, setMode, email, setEmail, password, setPassword, error, message, onSubmit }: { mode: AuthMode; setMode: (mode: AuthMode) => void; email: string; setEmail: (value: string) => void; password: string; setPassword: (value: string) => void; error: string; message: string; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) { return <main className="flex min-h-screen items-center justify-center bg-[#f2f8f4] px-5 py-10"><div className="grid w-full max-w-[980px] overflow-hidden rounded-[28px] border border-[#dce9e1] bg-white shadow-lift lg:grid-cols-[1fr_0.9fr]"><div className="hidden bg-[#12251f] p-10 text-white lg:block"><Link href="/" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2b9c82]"><BookOpen size={20} /></span><span className="font-display text-xl font-bold">LearnPathShala</span></Link><div className="mt-32"><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8fb6a5]">Editorial workspace</p><h1 className="mt-4 max-w-sm font-display text-5xl font-bold leading-[1.05] tracking-[-0.04em]">Make every story count.</h1><p className="mt-6 max-w-sm text-sm leading-7 text-[#abc6b8]">A calm, focused home for the current affairs that help learners move forward.</p></div></div><div className="p-7 sm:p-10"><Link href="/" className="flex items-center gap-2 text-sm font-bold text-[#126b5b] lg:hidden"><BookOpen size={18} /> LearnPathShala</Link><div className="mt-10 lg:mt-16"><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#16816d]">{mode === 'signin' ? 'Welcome back' : 'Set up your desk'}</p><h2 className="mt-3 font-display text-4xl font-bold tracking-[-0.035em] text-[#12251f]">{mode === 'signin' ? 'Sign in to publish.' : 'Create your editor account.'}</h2><p className="mt-3 text-sm leading-6 text-[#71877c]">Manage your current affairs library from one focused workspace.</p></div><form onSubmit={onSubmit} className="mt-8 space-y-5"><label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">Email address</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@learnpathshala.com" className="h-12 w-full rounded-xl border border-[#dce9e1] bg-[#fbfdfb] px-4 text-sm outline-none focus:border-[#68a78c] focus:ring-4 focus:ring-[#e1f0e7]" required /></label><label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">Password</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" className="h-12 w-full rounded-xl border border-[#dce9e1] bg-[#fbfdfb] px-4 text-sm outline-none focus:border-[#68a78c] focus:ring-4 focus:ring-[#e1f0e7]" required minLength={6} /></label>{error && <p className="rounded-lg bg-[#fff6f5] px-3 py-2 text-sm text-[#9a3e3c]">{error}</p>}{message && <p className="rounded-lg bg-[#eef8f1] px-3 py-2 text-sm text-[#24765c]">{message}</p>}<button type="submit" className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#126b5b] text-sm font-bold text-white hover:bg-[#0e584c]">{mode === 'signin' ? 'Open editorial desk' : 'Create editor account'} <ArrowUpRight size={16} /></button></form><div className="mt-7 text-center text-sm text-[#71877c]">{mode === 'signin' ? 'New to the desk?' : 'Already have an account?'} <button onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')} className="font-bold text-[#126b5b] hover:underline">{mode === 'signin' ? 'Create an account' : 'Sign in instead'}</button></div></div></div></main>; }

function RichTextEditor({
  value,
  onChange,
  uploadInlineImage,
}: {
  value: string;
  onChange: (value: string) => void;
  uploadInlineImage: (file: File) => Promise<string | null>;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const initializedRef = useRef(false);

  const escapeText = (text: string) =>
    text.replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[character] || character);

  useEffect(() => {
    if (!editorRef.current || initializedRef.current) return;
    const looksLikeHtml = /<(p|h[1-6]|ul|ol|li|blockquote|strong|b|em|i|u|a|img)\b/i.test(value);
    editorRef.current.innerHTML = looksLikeHtml
      ? value
      : value.split(/\n\s*\n/).filter(Boolean).map((paragraph) => `<p>${escapeText(paragraph).replace(/\n/g, '<br>')}</p>`).join('');
    initializedRef.current = true;
  }, [value]);

  const sync = () => {
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  };

  const command = (name: string, argument?: string) => {
    editorRef.current?.focus();
    document.execCommand(name, false, argument);
    sync();
  };

  const insertLink = () => {
    const url = window.prompt('Enter a link beginning with https:// or http://');
    if (!url) return;
    const trimmed = url.trim();
    if (!/^(https?:\/\/|mailto:)/i.test(trimmed)) {
      window.alert('Please enter a valid HTTP, HTTPS, or mailto link.');
      return;
    }
    command('createLink', trimmed);
  };

  const insertImage = async (file?: File) => {
    if (!file) return;
    const url = await uploadInlineImage(file);
    if (!url || !editorRef.current) return;
    editorRef.current.focus();
    document.execCommand('insertHTML', false, `<p><img src="${url}" alt="${escapeText(file.name.replace(/\.[^.]+$/, ''))}" /></p><p><br></p>`);
    sync();
  };

  const tool = (label: string, icon: ReactNode, action: () => void) => (
    <button key={label} type="button" title={label} aria-label={label}
      onMouseDown={(event) => event.preventDefault()} onClick={action}
      className="flex h-9 w-9 items-center justify-center rounded-lg text-[#527066] transition hover:bg-[#e1f0e7] hover:text-[#126b5b]">
      {icon}
    </button>
  );

  return (
    <div className="overflow-hidden rounded-xl border border-[#dce9e1] bg-white">
      <div className="flex flex-wrap items-center gap-1 border-b border-[#e5eee8] bg-[#f8fbf9] p-2">
        {tool('Bold', <Bold size={17} />, () => command('bold'))}
        {tool('Italic', <Italic size={17} />, () => command('italic'))}
        {tool('Underline', <Underline size={17} />, () => command('underline'))}
        <span className="mx-1 h-6 w-px bg-[#dce9e1]" />
        {tool('Heading 2', <Heading2 size={18} />, () => command('formatBlock', 'h2'))}
        {tool('Paragraph', <span className="text-xs font-bold">P</span>, () => command('formatBlock', 'p'))}
        {tool('Bullet list', <List size={18} />, () => command('insertUnorderedList'))}
        {tool('Numbered list', <ListOrdered size={18} />, () => command('insertOrderedList'))}
        {tool('Quote', <Quote size={17} />, () => command('formatBlock', 'blockquote'))}
        <span className="mx-1 h-6 w-px bg-[#dce9e1]" />
        {tool('Insert link', <Link2 size={17} />, insertLink)}
        {tool('Insert image', <ImagePlus size={18} />, () => imageInputRef.current?.click())}
        {tool('Undo', <Undo size={17} />, () => command('undo'))}
        {tool('Redo', <Redo size={17} />, () => command('redo'))}
        <input ref={imageInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
          onChange={(event) => { void insertImage(event.target.files?.[0]); event.currentTarget.value = ''; }} />
      </div>
      <div ref={editorRef} contentEditable suppressContentEditableWarning onInput={sync} onBlur={sync}
        role="textbox" aria-label="Article content" aria-multiline="true"
        data-placeholder="Start writing your article here..."
        className="article-editor min-h-[360px] max-h-[65vh] overflow-y-auto px-5 py-5 text-sm leading-8 text-[#263f33] outline-none" />
      <div className="flex items-center justify-between border-t border-[#e5eee8] bg-[#fbfdfb] px-4 py-3">
        <p className="text-xs text-[#82958b]">Format your article and insert images directly into the story.</p>
        <span className="text-xs font-semibold text-[#16816d]">Rich text editor</span>
      </div>
    </div>
  );
}

function Editor({ form, change, editing, saving, uploading, uploadImage, uploadInlineImage, close, submit }: { form: Form; change: (patch: Partial<Form>) => void; editing: boolean; saving: boolean; uploading: boolean; uploadImage: (file: File) => Promise<void>; uploadInlineImage: (file: File) => Promise<string | null>; close: () => void; submit: (event: FormEvent<HTMLFormElement>) => void }) { return <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#10251f]/50 p-0 backdrop-blur-sm sm:items-center sm:p-6"><div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-t-[28px] bg-white shadow-lift sm:rounded-[28px]"><div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e5eee8] bg-white/95 px-6 py-5 backdrop-blur sm:px-8"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#16816d]">{editing ? 'Edit story' : 'New story'}</p><h2 className="mt-1 font-display text-2xl font-bold text-[#12251f]">Shape your brief</h2></div><button onClick={close} className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f1f7f3] text-[#557267]" aria-label="Close editor"><X size={18} /></button></div><form onSubmit={submit} className="space-y-6 p-6 sm:p-8"><label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">Headline</span><input value={form.title} onChange={(event) => { const title = event.target.value; change({ title, ...(!editing && !form.slug ? { slug: slugify(title) } : {}) }); }} placeholder="Write a clear, useful headline" className="h-12 w-full rounded-xl border border-[#dce9e1] px-4 text-sm font-semibold outline-none focus:border-[#68a78c] focus:ring-4 focus:ring-[#e1f0e7]" required /></label><div className="grid gap-5 sm:grid-cols-2"><label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">Topic</span><select value={form.category} onChange={(event) => change({ category: event.target.value })} className="h-12 w-full rounded-xl border border-[#dce9e1] bg-white px-4 text-sm outline-none focus:border-[#68a78c]">{categoryOptions.map((item) => <option key={item}>{item}</option>)}</select></label><label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">Reading time</span><input type="number" min={1} max={60} value={form.read_time} onChange={(event) => change({ read_time: Number(event.target.value) })} className="h-12 w-full rounded-xl border border-[#dce9e1] px-4 text-sm outline-none focus:border-[#68a78c]" /></label></div><label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">Short summary</span><textarea value={form.excerpt} onChange={(event) => change({ excerpt: event.target.value })} rows={3} placeholder="Give readers the key takeaway in two sentences." className="w-full resize-none rounded-xl border border-[#dce9e1] px-4 py-3 text-sm leading-6 outline-none focus:border-[#68a78c] focus:ring-4 focus:ring-[#e1f0e7]" required /></label><div className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">Article body</span><RichTextEditor value={form.content} onChange={(content) => change({ content })} uploadInlineImage={uploadInlineImage} /></div><div className="rounded-2xl border border-[#dce9e1] bg-[#fbfdfb] p-5"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">Cover image</p><p className="mt-1 text-xs leading-5 text-[#82958b]">JPEG, PNG, or WebP. Maximum 5 MB.</p></div><ImagePlus size={20} className="text-[#16816d]" /></div>{form.image_url ? <div className="mt-4 flex items-center gap-4"><img src={form.image_url} alt={form.image_alt || form.title} className="h-20 w-28 rounded-xl object-cover" /><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-[#527066]">Image ready for publishing</p><button type="button" onClick={() => change({ image_url: '', image_alt: '' })} className="mt-2 text-xs font-bold text-[#b65b58]">Remove image</button></div></div> : <label className="mt-4 flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-[#9ec6ad] bg-white px-4 py-5 text-sm font-bold text-[#126b5b] transition hover:bg-[#eef8f1]"><input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading} onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadImage(file); event.currentTarget.value = ''; }} />{uploading ? 'Uploading image...' : 'Choose a local image'}</label>}{form.image_url && <label className="mt-4 block"><span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">Image alt text</span><input value={form.image_alt} onChange={(event) => change({ image_alt: event.target.value })} placeholder="Describe the image for readers who cannot see it" className="h-11 w-full rounded-xl border border-[#dce9e1] bg-white px-4 text-sm outline-none focus:border-[#68a78c]" /></label>}</div><SeoScore form={form} change={change} /><div className="grid gap-5 sm:grid-cols-2"><label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">Status</span><select value={form.status} onChange={(event) => change({ status: event.target.value as ArticleStatus })} className="h-12 w-full rounded-xl border border-[#dce9e1] bg-white px-4 text-sm outline-none focus:border-[#68a78c]"><option value="draft">Draft</option><option value="published">Published</option></select></label><label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">Publish date</span><input type="datetime-local" value={form.published_at} disabled={form.status === 'draft'} onChange={(event) => change({ published_at: event.target.value })} className="h-12 w-full rounded-xl border border-[#dce9e1] px-4 text-sm outline-none disabled:bg-[#f3f7f4] focus:border-[#68a78c]" /></label></div><label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#dce9e1] bg-[#fbfdfb] p-4"><input type="checkbox" checked={form.featured} onChange={(event) => change({ featured: event.target.checked })} className="h-4 w-4 accent-[#126b5b]" /><span><span className="block text-sm font-bold text-[#284b3c]">Feature on the homepage</span><span className="mt-1 block text-xs text-[#82958b]">Make this the first story readers see.</span></span></label><div className="flex flex-col-reverse gap-3 border-t border-[#e5eee8] pt-6 sm:flex-row sm:justify-end"><button type="button" onClick={close} className="rounded-xl px-5 py-3 text-sm font-bold text-[#71877c]">Cancel</button><button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#126b5b] px-6 py-3 text-sm font-bold text-white disabled:opacity-60">{saving ? 'Saving...' : editing ? <><Check size={16} /> Save changes</> : <><Plus size={16} /> Create article</>}</button></div></form></div></div>; }

function SeoScore({ form, change }: { form: Form; change: (patch: Partial<Form>) => void }) {
  const focusKeywords = form.focus_keywords.split(',').map((keyword) => keyword.trim().toLowerCase()).filter(Boolean);
  const checks = [
    { label: 'SEO title is 30–60 characters', pass: form.seo_title.trim().length >= 30 && form.seo_title.trim().length <= 60 },
    { label: 'Meta description is 120–160 characters', pass: form.seo_description.trim().length >= 120 && form.seo_description.trim().length <= 160 },
    { label: 'Focus phrases are defined', pass: focusKeywords.length > 0 },
    { label: 'A focus phrase appears in title or slug', pass: focusKeywords.some((keyword) => `${form.seo_title} ${form.slug}`.toLowerCase().includes(keyword)) },
    { label: 'A focus phrase appears in the article body', pass: focusKeywords.some((keyword) => form.content.toLowerCase().includes(keyword)) },
    { label: 'Summary is detailed enough', pass: form.excerpt.trim().length >= 80 },
    { label: 'Article has enough useful context', pass: form.content.trim().length >= 600 },
    { label: 'Cover image has descriptive alt text', pass: Boolean(form.image_url && form.image_alt.trim().length >= 8) },
  ];
  const score = Math.round((checks.filter((check) => check.pass).length / checks.length) * 100);
  const level = score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : score >= 40 ? 'Needs work' : 'Early draft';
  const levelColor = score >= 80 ? 'text-[#24765c] bg-[#e9f6ed]' : score >= 60 ? 'text-[#a76027] bg-[#fff5e5]' : 'text-[#b65b58] bg-[#f8e8e7]';
  return <section className="rounded-2xl border border-[#dce9e1] bg-[#f5faf6] p-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex items-center gap-2"><Gauge size={18} className="text-[#16816d]" /><p className="text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">SEO test editor</p></div><p className="mt-1 text-xs leading-5 text-[#82958b]">Improve the story before publishing. This score is an editorial guide, not a ranking guarantee.</p></div><div className={`inline-flex items-center gap-2 self-start rounded-full px-3 py-2 text-xs font-bold ${levelColor}`}><span className="text-lg">{score}</span>/100 · {level}</div></div><div className="mt-5 h-2 overflow-hidden rounded-full bg-[#dce9e1]"><div className={`h-full rounded-full transition-all ${score >= 80 ? 'bg-[#2b9c82]' : score >= 60 ? 'bg-[#dda63f]' : 'bg-[#c04b49]'}`} style={{ width: `${score}%` }} /></div><div className="mt-5 grid gap-3 sm:grid-cols-2">{checks.map((check) => <div key={check.label} className="flex items-center gap-2 text-xs font-semibold text-[#527066]">{check.pass ? <CheckCircle2 size={15} className="shrink-0 text-[#2b9c82]" /> : <AlertCircle size={15} className="shrink-0 text-[#c04b49]" />}{check.label}</div>)}</div><div className="mt-6 grid gap-5 sm:grid-cols-2"><label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">SEO title <span className="font-normal text-[#9aac9f]">{form.seo_title.length}/60</span></span><input value={form.seo_title} onChange={(event) => change({ seo_title: event.target.value })} placeholder="Search-friendly title" maxLength={70} className="h-11 w-full rounded-xl border border-[#dce9e1] bg-white px-4 text-sm outline-none focus:border-[#68a78c]" /></label><label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">Focus phrases <span className="font-normal text-[#9aac9f]">comma separated</span></span><input value={form.focus_keywords} onChange={(event) => change({ focus_keywords: event.target.value })} placeholder="current affairs 2026, daily current affairs" className="h-11 w-full rounded-xl border border-[#dce9e1] bg-white px-4 text-sm outline-none focus:border-[#68a78c]" /></label></div><label className="mt-5 block"><span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">Meta description <span className="font-normal text-[#9aac9f]">{form.seo_description.length}/160</span></span><textarea value={form.seo_description} onChange={(event) => change({ seo_description: event.target.value })} rows={3} maxLength={180} placeholder="Explain why a learner should open this story." className="w-full resize-none rounded-xl border border-[#dce9e1] bg-white px-4 py-3 text-sm leading-6 outline-none focus:border-[#68a78c]" /></label><div className="mt-5 grid gap-5 sm:grid-cols-2"><label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">SEO keywords <span className="font-normal text-[#9aac9f]">comma separated</span></span><input value={form.seo_keywords} onChange={(event) => change({ seo_keywords: event.target.value })} placeholder="RBI, banking news, exam prep" className="h-11 w-full rounded-xl border border-[#dce9e1] bg-white px-4 text-sm outline-none focus:border-[#68a78c]" /></label><label className="block"><span className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#587366]"><Link2 size={13} /> Canonical URL</span><input value={form.canonical_url} onChange={(event) => change({ canonical_url: event.target.value })} placeholder="https://learnpathshala.com/..." className="h-11 w-full rounded-xl border border-[#dce9e1] bg-white px-4 text-sm outline-none focus:border-[#68a78c]" /></label></div><div className="mt-5 rounded-xl border border-[#dce9e1] bg-white p-4"><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#82958b]">Search preview</p><p className="mt-3 truncate text-lg font-medium text-[#1a0dab]">{form.seo_title || form.title || 'Your search title will appear here'}</p><p className="mt-1 truncate text-xs text-[#16816d]">learnpathshala.com › current-affairs › {form.slug || 'your-story-slug'}</p><p className="mt-2 line-clamp-2 text-sm leading-6 text-[#52615a]">{form.seo_description || form.excerpt || 'Your search description will appear here.'}</p></div><label className="mt-5 flex cursor-pointer items-center gap-3 text-xs font-semibold text-[#527066]"><input type="checkbox" checked={form.seo_noindex} onChange={(event) => change({ seo_noindex: event.target.checked })} className="h-4 w-4 accent-[#126b5b]" /> Keep this draft out of search engines</label></section>; }
