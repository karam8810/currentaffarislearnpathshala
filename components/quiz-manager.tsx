
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import {
  AlertCircle,
  Check,
  ClipboardList,
  ListPlus,
  Pencil,
  Plus,
  RefreshCcw,
  Trash2,
  Users,
  X,
} from 'lucide-react';

import { supabase } from '@/lib/supabase';
import type { Quiz, QuizAttempt, QuizQuestion } from '@/lib/types';
import { categoryOptions } from '@/lib/types';

// --------------------------------------------------
// TYPES AND HELPERS
// --------------------------------------------------

type QuizStatus = 'draft' | 'published';
type CorrectOption = 'a' | 'b' | 'c' | 'd';

type QuestionForm = {
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: CorrectOption;
};

type QuizForm = {
  title: string;
  description: string;
  category: string;
  status: QuizStatus;
  published_at: string;
};

const optionLabels: Record<CorrectOption, string> = {
  a: 'A',
  b: 'B',
  c: 'C',
  d: 'D',
};

const optionKeys: CorrectOption[] = ['a', 'b', 'c', 'd'];

const blankQuestion = (): QuestionForm => ({
  question_text: '',
  option_a: '',
  option_b: '',
  option_c: '',
  option_d: '',
  correct_option: 'a',
});

const toLocalDateTime = (value?: string | null) => {
  const date = value ? new Date(value) : new Date();

  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 16);
  }

  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
};

const dateLabel = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
};

function getErrorMessage(error: {
  message: string;
  code?: string;
  details?: string;
  hint?: string;
}) {
  return [
    error.message,
    error.details,
    error.hint,
    error.code ? `Code: ${error.code}` : '',
  ]
    .filter(Boolean)
    .join(' | ');
}

function getErrorText(error: unknown) {
  if (error instanceof Error) return error.message;

  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error
  ) {
    return String(error.message);
  }

  return 'An unexpected error occurred.';
}

// --------------------------------------------------
// MAIN QUIZ MANAGER
// --------------------------------------------------

export default function QuizManager() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [editorQuiz, setEditorQuiz] = useState<Quiz | 'new' | null>(null);
  const [questionsQuiz, setQuestionsQuiz] = useState<Quiz | null>(null);
  const [resultsQuiz, setResultsQuiz] = useState<Quiz | null>(null);

  // Load quiz data
  const load = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    else setRefreshing(true);

    setError('');

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error(
          'Your session has expired. Please sign in again.'
        );
      }

      const [quizResult, questionResult, attemptResult] =
        await Promise.all([
          supabase
            .from('quizzes')
            .select('*')
            .order('updated_at', { ascending: false }),

          supabase
            .from('quiz_questions')
            .select('*')
            .order('position', { ascending: true }),

          supabase
            .from('quiz_attempts')
            .select('*')
            .order('created_at', { ascending: false }),
        ]);

      if (quizResult.error) {
        throw new Error(
          `Quiz loading failed: ${getErrorMessage(quizResult.error)}`
        );
      }

      if (questionResult.error) {
        throw new Error(
          `Question loading failed: ${getErrorMessage(questionResult.error)}`
        );
      }

      if (attemptResult.error) {
        throw new Error(
          `Student results loading failed: ${getErrorMessage(attemptResult.error)}`
        );
      }

      setQuizzes((quizResult.data ?? []) as Quiz[]);
      setQuestions((questionResult.data ?? []) as QuizQuestion[]);
      setAttempts((attemptResult.data ?? []) as QuizAttempt[]);
    } catch (err) {
      console.error('Quiz manager loading error:', err);
      setError(getErrorText(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Calculate statistics efficiently
  const stats = useMemo(() => {
    const questionCounts: Record<string, number> = {};
    const attemptGroups: Record<string, QuizAttempt[]> = {};

    questions.forEach((question) => {
      questionCounts[question.quiz_id] =
        (questionCounts[question.quiz_id] || 0) + 1;
    });

    attempts.forEach((attempt) => {
      if (!attemptGroups[attempt.quiz_id]) {
        attemptGroups[attempt.quiz_id] = [];
      }

      attemptGroups[attempt.quiz_id].push(attempt);
    });

    const result: Record<
      string,
      { questions: number; attempts: number; avg: number }
    > = {};

    quizzes.forEach((quiz) => {
      const quizAttempts = attemptGroups[quiz.id] || [];

      const average = quizAttempts.length
        ? quizAttempts.reduce(
            (sum, attempt) =>
              sum +
              (attempt.total
                ? attempt.score / attempt.total
                : 0),
            0
          ) / quizAttempts.length
        : 0;

      result[quiz.id] = {
        questions: questionCounts[quiz.id] || 0,
        attempts: quizAttempts.length,
        avg: Math.round(average * 100),
      };
    });

    return result;
  }, [quizzes, questions, attempts]);

  // Delete quiz and associated records
  const removeQuiz = async (quiz: Quiz) => {
    const confirmed = window.confirm(
      `Delete "${quiz.title}"? Its questions and student attempts will also be deleted.`
    );

    if (!confirmed) return;

    setError('');

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error('Please sign in again.');
      }

      // Explicitly delete dependent records because the supplied
      // database schema does not specify ON DELETE CASCADE.
      const { error: attemptsError } = await supabase
        .from('quiz_attempts')
        .delete()
        .eq('quiz_id', quiz.id);

      if (attemptsError) throw attemptsError;

      const { error: questionsError } = await supabase
        .from('quiz_questions')
        .delete()
        .eq('quiz_id', quiz.id);

      if (questionsError) throw questionsError;

      const { error: quizError } = await supabase
        .from('quizzes')
        .delete()
        .eq('id', quiz.id);

      if (quizError) throw quizError;

      await load(false);
    } catch (err) {
      console.error('Quiz deletion error:', err);
      setError(`Could not delete quiz: ${getErrorText(err)}`);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#16816d]">
            Quiz studio
          </p>

          <p className="mt-1 text-sm text-[#71877c]">
            Build quizzes, manage questions and track student performance.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void load(false)}
            disabled={refreshing || loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#cbe5d5] px-4 py-3 text-sm font-bold text-[#126b5b] disabled:opacity-50"
          >
            <RefreshCcw
              size={16}
              className={refreshing ? 'animate-spin' : ''}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => setEditorQuiz('new')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#126b5b] px-4 py-3 text-sm font-bold text-white shadow-[0_8px_18px_rgba(18,107,91,0.18)]"
          >
            <Plus size={17} />
            New quiz
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-[#f0c8c6] bg-[#fff6f5] px-4 py-3 text-sm leading-6 text-[#9a3e3c]">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p className="break-words">{error}</p>
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="space-y-3">
          <div className="h-24 animate-pulse rounded-xl bg-[#edf5ef]" />
          <div className="h-24 animate-pulse rounded-xl bg-[#edf5ef]" />
        </div>
      ) : quizzes.length === 0 ? (
        <div className="rounded-2xl border border-[#dce9e1] bg-white px-6 py-16 text-center">
          <ClipboardList
            className="mx-auto text-[#9eb9aa]"
            size={30}
          />

          <h2 className="mt-3 font-display text-2xl font-bold text-[#26493a]">
            No quizzes yet
          </h2>

          <p className="mt-1 text-sm text-[#82958b]">
            Create your first quiz for students to attempt.
          </p>

          <button
            type="button"
            onClick={() => setEditorQuiz('new')}
            className="mt-5 rounded-xl bg-[#126b5b] px-5 py-3 text-sm font-bold text-white"
          >
            Create your first quiz
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {quizzes.map((quiz) => {
            const quizStats = stats[quiz.id];

            return (
              <div
                key={quiz.id}
                className="rounded-2xl border border-[#dce9e1] bg-white p-5 shadow-soft sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8a9d93]">
                      <span className="text-[#16816d]">
                        {quiz.category}
                      </span>

                      <span className="h-1 w-1 rounded-full bg-[#bfd0c5]" />

                      <span
                        className={
                          quiz.status === 'published'
                            ? 'text-[#24765c]'
                            : 'text-[#a76027]'
                        }
                      >
                        {quiz.status}
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-2xl font-bold text-[#12251f]">
                      {quiz.title}
                    </h3>

                    {quiz.description && (
                      <p className="mt-1 line-clamp-2 max-w-2xl text-sm text-[#8a9d93]">
                        {quiz.description}
                      </p>
                    )}

                    <p className="mt-2 text-xs text-[#9aaa9f]">
                      Updated: {dateLabel(quiz.updated_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#527066]">
                    <span className="rounded-full bg-[#eef8f1] px-3 py-1.5">
                      {quizStats?.questions ?? 0} questions
                    </span>

                    <span className="rounded-full bg-[#eef8f1] px-3 py-1.5">
                      {quizStats?.attempts ?? 0} attempts
                    </span>

                    <span className="rounded-full bg-[#fff6e8] px-3 py-1.5 text-[#8d5a2b]">
                      {quizStats?.attempts
                        ? `${quizStats.avg}% avg`
                        : 'No scores yet'}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#edf3ee] pt-4">
                  <button
                    type="button"
                    onClick={() => setQuestionsQuiz(quiz)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#cbe5d5] px-4 py-2.5 text-xs font-bold text-[#126b5b] hover:bg-[#eef8f1]"
                  >
                    <ListPlus size={15} />
                    Questions
                  </button>

                  <button
                    type="button"
                    onClick={() => setResultsQuiz(quiz)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#cbe5d5] px-4 py-2.5 text-xs font-bold text-[#126b5b] hover:bg-[#eef8f1]"
                  >
                    <Users size={15} />
                    Student results
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditorQuiz(quiz)}
                    className="rounded-xl p-2.5 text-[#789084] hover:bg-[#e1f0e7] hover:text-[#126b5b]"
                    aria-label={`Edit ${quiz.title}`}
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() => void removeQuiz(quiz)}
                    className="rounded-xl p-2.5 text-[#789084] hover:bg-[#f8e8e7] hover:text-[#b65b58]"
                    aria-label={`Delete ${quiz.title}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      {editorQuiz && (
        <QuizEditor
          quiz={editorQuiz === 'new' ? null : editorQuiz}
          close={() => setEditorQuiz(null)}
          saved={async () => {
            setEditorQuiz(null);
            await load(false);
          }}
        />
      )}

      {questionsQuiz && (
        <QuestionManager
          key={questionsQuiz.id}
          quiz={questionsQuiz}
          questions={questions.filter(
            (question) => question.quiz_id === questionsQuiz.id
          )}
          close={() => setQuestionsQuiz(null)}
          changed={() => void load(false)}
        />
      )}

      {resultsQuiz && (
        <ResultsPanel
          quiz={resultsQuiz}
          attempts={attempts.filter(
            (attempt) => attempt.quiz_id === resultsQuiz.id
          )}
          close={() => setResultsQuiz(null)}
        />
      )}
    </div>
  );
}

// --------------------------------------------------
// QUIZ CREATE / EDIT
// --------------------------------------------------

function QuizEditor({
  quiz,
  close,
  saved,
}: {
  quiz: Quiz | null;
  close: () => void;
  saved: () => void | Promise<void>;
}) {
  const [form, setForm] = useState<QuizForm>({
    title: quiz?.title ?? '',
    description: quiz?.description ?? '',
    category: quiz?.category ?? 'National',
    status: quiz?.status ?? 'draft',
    published_at: toLocalDateTime(quiz?.published_at),
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    if (saving) return;

    if (!form.title.trim()) {
      setError('Please enter a quiz title.');
      return;
    }

    if (!form.category.trim()) {
      setError('Please select a quiz topic.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error(
          'Your session has expired. Please sign in again.'
        );
      }

      let publishedAt: string | null = null;

      if (form.status === 'published') {
        const publishDate = new Date(form.published_at);

        if (Number.isNaN(publishDate.getTime())) {
          throw new Error('Please select a valid publish date.');
        }

        publishedAt = publishDate.toISOString();
      }

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        status: form.status,
        published_at: publishedAt,
        updated_at: new Date().toISOString(),
      };

      let result;

      if (quiz) {
        result = await supabase
          .from('quizzes')
          .update(payload)
          .eq('id', quiz.id)
          .select('id')
          .maybeSingle();
      } else {
        result = await supabase
          .from('quizzes')
          .insert({
            ...payload,
            created_by: user.id,
          })
          .select('id')
          .single();
      }

      if (result.error) {
        console.error('Quiz save error:', result.error);
        throw new Error(getErrorMessage(result.error));
      }

      if (!result.data) {
        throw new Error(
          'No quiz was saved. Check your admin permissions and RLS policies.'
        );
      }

      await saved();
    } catch (err) {
      console.error('Quiz editor error:', err);
      setError(getErrorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={quiz ? 'Edit quiz' : 'New quiz'}
      subtitle="Students see published quizzes on the quiz page."
      close={close}
    >
      <div className="space-y-5">
        <label className="block">
          <span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">
            Quiz title
          </span>

          <input
            value={form.title}
            onChange={(event) =>
              setForm({ ...form, title: event.target.value })
            }
            placeholder="e.g. Weekly current affairs test"
            maxLength={200}
            className="h-12 w-full rounded-xl border border-[#dce9e1] px-4 text-sm font-semibold outline-none focus:border-[#68a78c] focus:ring-4 focus:ring-[#e1f0e7]"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">
            Description
          </span>

          <textarea
            value={form.description}
            onChange={(event) =>
              setForm({ ...form, description: event.target.value })
            }
            rows={3}
            maxLength={2000}
            placeholder="Tell students what this quiz covers."
            className="w-full resize-none rounded-xl border border-[#dce9e1] px-4 py-3 text-sm leading-6 outline-none focus:border-[#68a78c] focus:ring-4 focus:ring-[#e1f0e7]"
          />
        </label>

        <div className="grid gap-5 sm:grid-cols-3">
          <label className="block">
            <span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">
              Topic
            </span>

            <select
              value={form.category}
              onChange={(event) =>
                setForm({ ...form, category: event.target.value })
              }
              className="h-12 w-full rounded-xl border border-[#dce9e1] bg-white px-4 text-sm outline-none focus:border-[#68a78c]"
            >
              {categoryOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">
              Status
            </span>

            <select
              value={form.status}
              onChange={(event) =>
                setForm({
                  ...form,
                  status: event.target.value as QuizStatus,
                })
              }
              className="h-12 w-full rounded-xl border border-[#dce9e1] bg-white px-4 text-sm outline-none focus:border-[#68a78c]"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">
              Publish date
            </span>

            <input
              type="datetime-local"
              value={form.published_at}
              disabled={form.status === 'draft'}
              onChange={(event) =>
                setForm({ ...form, published_at: event.target.value })
              }
              className="h-12 w-full rounded-xl border border-[#dce9e1] px-4 text-sm outline-none disabled:bg-[#f3f7f4] focus:border-[#68a78c]"
            />
          </label>
        </div>

        {error && (
          <div className="break-words rounded-lg border border-[#f0c8c6] bg-[#fff6f5] px-3 py-3 text-sm leading-6 text-[#9a3e3c]">
            <AlertCircle size={15} className="mr-1 inline" />
            {error}
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-[#e5eee8] pt-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={close}
            disabled={saving}
            className="rounded-xl px-5 py-3 text-sm font-bold text-[#71877c]"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={() => void save()}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#126b5b] px-6 py-3 text-sm font-bold text-white disabled:opacity-60"
          >
            {saving ? (
              'Saving...'
            ) : (
              <>
                <Check size={16} />
                Save quiz
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// --------------------------------------------------
// QUESTION MANAGER
// --------------------------------------------------

function QuestionManager({
  quiz,
  questions,
  close,
  changed,
}: {
  quiz: Quiz;
  questions: QuizQuestion[];
  close: () => void;
  changed: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<QuestionForm>(blankQuestion());
  const [showNew, setShowNew] = useState(questions.length === 0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const saveQuestion = async (
    id: string | null,
    form: QuestionForm,
    reset: () => void
  ) => {
    if (busy) return;

    const values = [
      form.question_text,
      form.option_a,
      form.option_b,
      form.option_c,
      form.option_d,
    ];

    if (values.some((value) => !value.trim())) {
      setError('Fill in the question and all four options.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error('Please sign in again.');
      }

      const existingPosition = id
        ? questions.find((question) => question.id === id)?.position ?? 0
        : questions.length;

      const payload = {
        quiz_id: quiz.id,
        question_text: form.question_text.trim(),
        option_a: form.option_a.trim(),
        option_b: form.option_b.trim(),
        option_c: form.option_c.trim(),
        option_d: form.option_d.trim(),
        correct_option: form.correct_option,
        position: existingPosition,
        updated_at: new Date().toISOString(),
      };

      const result = id
        ? await supabase
            .from('quiz_questions')
            .update(payload)
            .eq('id', id)
            .select('id')
            .maybeSingle()
        : await supabase
            .from('quiz_questions')
            .insert(payload)
            .select('id')
            .single();

      if (result.error) throw result.error;

      if (!result.data) {
        throw new Error(
          'Question was not saved. Check your admin permissions.'
        );
      }

      reset();
      changed();
    } catch (err) {
      console.error('Question save error:', err);
      setError(getErrorText(err));
    } finally {
      setBusy(false);
    }
  };

  const removeQuestion = async (question: QuizQuestion) => {
    if (!window.confirm('Delete this question?')) return;

    setError('');

    try {
      const { error: deleteError } = await supabase
        .from('quiz_questions')
        .delete()
        .eq('id', question.id);

      if (deleteError) throw deleteError;

      if (editingId === question.id) {
        setEditingId(null);
        setDraft(blankQuestion());
      }

      changed();
    } catch (err) {
      console.error('Question delete error:', err);
      setError(getErrorText(err));
    }
  };

  const updateDraft = (patch: Partial<QuestionForm>) => {
    setDraft((current) => ({ ...current, ...patch }));
  };

  const questionForm = (
    form: QuestionForm,
    setForm: (patch: Partial<QuestionForm>) => void,
    submit: () => void,
    cancel: (() => void) | null
  ) => (
    <div className="space-y-4 rounded-2xl border border-[#cbe5d5] bg-[#f7fbf8] p-5">
      <label className="block">
        <span className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">
          Question
        </span>

        <textarea
          value={form.question_text}
          onChange={(event) =>
            setForm({ question_text: event.target.value })
          }
          rows={2}
          placeholder="Enter your question"
          className="w-full resize-none rounded-xl border border-[#dce9e1] px-4 py-3 text-sm outline-none focus:border-[#68a78c]"
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        {optionKeys.map((key) => {
          const field = `option_${key}` as
            | 'option_a'
            | 'option_b'
            | 'option_c'
            | 'option_d';

          return (
            <label
              key={key}
              className="flex items-center gap-2 rounded-xl border border-[#dce9e1] bg-white px-3 py-2"
            >
              <input
                type="radio"
                name={`correct-${editingId ?? 'new'}`}
                checked={form.correct_option === key}
                onChange={() =>
                  setForm({ correct_option: key })
                }
                className="h-4 w-4 shrink-0 accent-[#126b5b]"
                aria-label={`Mark option ${optionLabels[key]} correct`}
              />

              <input
                value={form[field]}
                onChange={(event) =>
                  setForm({ [field]: event.target.value })
                }
                placeholder={`Option ${optionLabels[key]}`}
                className="h-9 w-full bg-transparent text-sm outline-none"
              />
            </label>
          );
        })}
      </div>

      <p className="text-xs text-[#82958b]">
        Select the circle next to the correct answer.
      </p>

      {error && (
        <p className="break-words rounded-lg bg-[#fff6f5] px-3 py-2 text-sm text-[#9a3e3c]">
          <AlertCircle size={14} className="mr-1 inline" />
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-[#126b5b] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {busy ? 'Saving...' : <><Check size={15} /> Save question</>}
        </button>

        {cancel && (
          <button
            type="button"
            onClick={cancel}
            className="rounded-xl px-4 py-2.5 text-sm font-bold text-[#71877c]"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );

  return (
    <Modal
      title="Questions"
      subtitle={`${quiz.title} · ${questions.length} question${questions.length === 1 ? '' : 's'}`}
      close={close}
    >
      <div className="space-y-4">
        {error && (
          <div className="break-words rounded-xl bg-[#fff6f5] px-4 py-3 text-sm text-[#9a3e3c]">
            {error}
          </div>
        )}

        {questions.map((question, index) => (
          <div key={question.id}>
            {editingId === question.id ? (
              questionForm(
                draft,
                updateDraft,
                () =>
                  void saveQuestion(question.id, draft, () => {
                    setEditingId(null);
                    setDraft(blankQuestion());
                  }),
                () => {
                  setEditingId(null);
                  setDraft(blankQuestion());
                  setError('');
                }
              )
            ) : (
              <div className="rounded-2xl border border-[#dce9e1] bg-white p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#16816d]">
                      Question {index + 1}
                    </p>

                    <p className="mt-1.5 text-sm font-semibold leading-6 text-[#1b3d30]">
                      {question.question_text}
                    </p>

                    <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                      {optionKeys.map((key) => {
                        const field = `option_${key}` as
                          | 'option_a'
                          | 'option_b'
                          | 'option_c'
                          | 'option_d';

                        return (
                          <p
                            key={key}
                            className={`text-xs ${
                              question.correct_option === key
                                ? 'font-bold text-[#24765c]'
                                : 'text-[#789084]'
                            }`}
                          >
                            {question.correct_option === key && (
                              <Check size={12} className="mr-1 inline" />
                            )}

                            {optionLabels[key]}. {question[field]}
                          </p>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(question.id);
                        setDraft({
                          question_text: question.question_text,
                          option_a: question.option_a,
                          option_b: question.option_b,
                          option_c: question.option_c,
                          option_d: question.option_d,
                          correct_option: question.correct_option,
                        });
                        setError('');
                      }}
                      className="rounded-lg p-2 text-[#789084] hover:bg-[#e1f0e7] hover:text-[#126b5b]"
                      aria-label={`Edit question ${index + 1}`}
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={() => void removeQuestion(question)}
                      className="rounded-lg p-2 text-[#789084] hover:bg-[#f8e8e7] hover:text-[#b65b58]"
                      aria-label={`Delete question ${index + 1}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}

        {showNew ? (
          questionForm(
            draft,
            updateDraft,
            () =>
              void saveQuestion(null, draft, () => {
                setDraft(blankQuestion());
                setShowNew(false);
              }),
            () => {
              setShowNew(false);
              setDraft(blankQuestion());
              setError('');
            }
          )
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraft(blankQuestion());
              setShowNew(true);
              setError('');
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#9ec6ad] bg-white px-4 py-5 text-sm font-bold text-[#126b5b] hover:bg-[#eef8f1]"
          >
            <Plus size={17} />
            Add a question
          </button>
        )}
      </div>
    </Modal>
  );
}

// --------------------------------------------------
// STUDENT RESULTS
// --------------------------------------------------

function ResultsPanel({
  quiz,
  attempts,
  close,
}: {
  quiz: Quiz;
  attempts: QuizAttempt[];
  close: () => void;
}) {
  const average = attempts.length
    ? Math.round(
        (attempts.reduce(
          (sum, attempt) =>
            sum +
            (attempt.total ? attempt.score / attempt.total : 0),
          0
        ) /
          attempts.length) *
          100
      )
    : 0;

  const best = attempts.reduce(
    (top, attempt) =>
      attempt.total &&
      attempt.score / attempt.total >
        (top?.total ? top.score / top.total : -1)
        ? attempt
        : top,
    null as QuizAttempt | null
  );

  return (
    <Modal
      title="Student results"
      subtitle={`${quiz.title} · ${attempts.length} attempt${attempts.length === 1 ? '' : 's'}`}
      close={close}
    >
      {attempts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#bcd8c6] bg-white px-6 py-14 text-center">
          <Users className="mx-auto text-[#9eb9aa]" size={28} />

          <h3 className="mt-3 font-display text-xl font-bold text-[#26493a]">
            No attempts yet
          </h3>

          <p className="mt-1 text-sm text-[#82958b]">
            Results appear here when students finish the quiz.
          </p>
        </div>
      ) : (
        <div>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#eef8f1] p-4 text-center">
              <p className="text-2xl font-bold text-[#126b5b]">
                {attempts.length}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#527066]">
                Attempts
              </p>
            </div>

            <div className="rounded-xl bg-[#eef8f1] p-4 text-center">
              <p className="text-2xl font-bold text-[#126b5b]">
                {average}%
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#527066]">
                Average score
              </p>
            </div>

            <div className="rounded-xl bg-[#fff6e8] p-4 text-center">
              <p className="text-2xl font-bold text-[#8d5a2b]">
                {best ? `${best.score}/${best.total}` : '—'}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#8d5a2b]">
                Highest score
              </p>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto rounded-2xl border border-[#dce9e1]">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#dce9e1] bg-[#f7fbf8] text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[#587366]">
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">When</th>
                </tr>
              </thead>

              <tbody>
                {attempts.map((attempt) => {
                  const percent = attempt.total
                    ? Math.round(
                        (attempt.score / attempt.total) * 100
                      )
                    : 0;

                  return (
                    <tr
                      key={attempt.id}
                      className="border-b border-[#edf3ee] last:border-0"
                    >
                      <td className="px-4 py-3 font-semibold text-[#284b3c]">
                        {attempt.student_name}
                      </td>

                      <td className="px-4 py-3 text-[#789084]">
                        {attempt.student_phone || '—'}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                            percent >= 60
                              ? 'bg-[#e9f6ed] text-[#24765c]'
                              : percent >= 40
                                ? 'bg-[#fff5e5] text-[#a76027]'
                                : 'bg-[#f8e8e7] text-[#b65b58]'
                          }`}
                        >
                          {attempt.score}/{attempt.total} · {percent}%
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-xs text-[#8a9d93]">
                        {dateLabel(attempt.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={close}
          className="rounded-xl border border-[#cbe5d5] px-5 py-2.5 text-sm font-bold text-[#126b5b] hover:bg-[#eef8f1]"
        >
          Close
        </button>
      </div>
    </Modal>
  );
}

// --------------------------------------------------
// REUSABLE MODAL
// --------------------------------------------------

function Modal({
  title,
  subtitle,
  close,
  children,
}: {
  title: string;
  subtitle: string;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#10251f]/50 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-t-[28px] bg-white p-6 shadow-lift sm:rounded-[28px] sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#12251f]">
              {title}
            </h2>

            <p className="mt-1 text-sm text-[#71877c]">
              {subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={close}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f1f7f3] text-[#557267]"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
