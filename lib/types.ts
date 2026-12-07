
export type ArticleStatus =
  | 'draft'
  | 'published'
  | 'unpublished'
  | 'scheduled'
  | 'trash';

export type CurrentAffair = {
  id: string;

  // Article information
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  source: string;

  // Publishing information
  status: ArticleStatus;
  featured: boolean;
  read_time: number;
  published_at: string | null;

  // Timestamps
  created_at: string;
  updated_at: string;

  // SEO information
  seo_title: string | null;
  seo_description: string | null;
  focus_keyword: string | null;

  // Supabase text[] columns
  focus_keywords: string[] | null;
  seo_keywords: string[] | null;

  canonical_url: string | null;

  // Image information
  image_url: string | null;
  image_alt: string | null;

  // SEO indexing
  seo_noindex: boolean;
};

export const categoryOptions = [
  'National',
  'International',
  'Banking',
  'Economy',
  'Science & Tech',
  'Defence',
  'Sports',
  'Culture',
] as const;

// Quiz types
export type Quiz = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'draft' | 'published';
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type QuizQuestion = {
  id: string;
  quiz_id: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: 'a' | 'b' | 'c' | 'd';
  position: number;
};

export type QuizAttempt = {
  id: string;
  quiz_id: string;
  student_name: string;
  student_phone: string;
  score: number;
  total: number;
  answers: Record<string, string>;
  created_at: string;
};

export const optionKeys = ['a', 'b', 'c', 'd'] as const;
