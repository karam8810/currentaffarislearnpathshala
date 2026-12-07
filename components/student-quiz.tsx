
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock3,
  GraduationCap,
  PartyPopper,
  Phone,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
  XCircle,
} from 'lucide-react';

import { supabase } from '@/lib/supabase';
import type { Quiz } from '@/lib/types';

type QuizOptionKey = 'a' | 'b' | 'c' | 'd';

type PublicQuizQuestion = {
  id: string;
  quiz_id: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  position: number;
};

type QuizResult = {
  score: number;
  total: number;
};

const optionKeys: QuizOptionKey[] = ['a', 'b', 'c', 'd'];

const optionLabels: Record<QuizOptionKey, string> = {
  a: 'A',
  b: 'B',
  c: 'C',
  d: 'D',
};

const getOptionText = (
  question: PublicQuizQuestion,
  key: QuizOptionKey
) => {
  const options: Record<QuizOptionKey, string> = {
    a: question.option_a,
    b: question.option_b,
    c: question.option_c,
    d: question.option_d,
  };

  return options[key] || '';
};

const formatDate = (value?: string | null) => {
  if (!value) return 'Recently published';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Recently published';
  }

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

// ==========================================
// MAIN STUDENT QUIZ PAGE
// ==========================================

export default function StudentQuiz() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);

  const loadQuizzes = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const { data, error: queryError } = await supabase
        .from('quizzes')
        .select('*')
        .eq('status', 'published')
        .order('published_at', { ascending: false });

      if (queryError) throw queryError;

      setQuizzes((data as Quiz[]) ?? []);
    } catch (err) {
      console.error('Quiz loading error:', err);

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load quizzes. Please try again.'
      );

      setQuizzes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQuizzes();
  }, [loadQuizzes]);

  const start = (quiz: Quiz) => {
    setActiveQuiz(quiz);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitQuiz = () => {
    setActiveQuiz(null);
    void loadQuizzes();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <main className="min-h-screen bg-[#f6faf7] text-[#12251f]">

      <div className="mx-auto max-w-[1240px] px-4 pb-20 pt-8 sm:px-6 lg:px-8 lg:pt-12">

        {/* Error */}
        {error && (
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
            <p>{error}</p>

            <button
              type="button"
              onClick={() => void loadQuizzes()}
              className="font-bold underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Quiz runner */}
        {activeQuiz ? (
          <QuizRunner
            key={activeQuiz.id}
            quiz={activeQuiz}
            onExit={exitQuiz}
          />
        ) : (
          <>
            {/* Hero section */}
            <section className="relative overflow-hidden rounded-[30px] bg-[#103d32] px-6 py-10 text-white shadow-[0_20px_60px_rgba(18,65,49,0.12)] sm:px-10 sm:py-14 lg:px-14">

              <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border border-white/10" />
              <div className="pointer-events-none absolute -right-5 -top-16 h-56 w-56 rounded-full border border-white/10" />
              <div className="pointer-events-none absolute -bottom-32 right-1/4 h-64 w-64 rounded-full bg-[#2b9c82]/20 blur-3xl" />

              <div className="relative z-10 max-w-2xl">

                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#c5e9d7]">
                  <Sparkles size={13} />
                  LearnPathshala Practice Zone
                </div>

                <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-[-0.04em] sm:text-5xl lg:text-6xl">
                  Challenge your
                  <span className="block text-[#a9e2c5]">
                    knowledge.
                  </span>
                </h1>

                <p className="mt-5 max-w-xl text-sm leading-7 text-white/70 sm:text-base sm:leading-8">
                  Practice current affairs, strengthen your preparation
                  and improve your performance with quizzes designed
                  for competitive exam aspirants.
                </p>

                <div className="mt-8 flex flex-wrap gap-3">
                  <div className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm">
                    <ClipboardList size={17} className="text-[#a9e2c5]" />
                    <span>Practice quizzes</span>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm">
                    <Trophy size={17} className="text-[#eac36c]" />
                    <span>Instant results</span>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm">
                    <GraduationCap size={18} className="text-[#a9e2c5]" />
                    <span>Exam preparation</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Quiz section heading */}
            <section className="mt-12">

              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#16816d]">
                    Practice and improve
                  </p>

                  <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.035em] text-[#12251f] sm:text-4xl">
                    Explore quizzes
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-[#71867b]">
                    Select a quiz and test how much you know.
                  </p>
                </div>

                {!loading && (
                  <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#dce9e1] bg-white px-4 py-3 text-sm font-semibold text-[#527066]">
                    <BookOpen size={17} className="text-[#126b5b]" />
                    {quizzes.length} {quizzes.length === 1 ? 'Quiz' : 'Quizzes'} available
                  </div>
                )}
              </div>

              {/* Loading skeleton */}
              {loading ? (
                <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div
                      key={index}
                      className="animate-pulse overflow-hidden rounded-3xl border border-[#e0ebe4] bg-white"
                    >
                      <div className="h-2 bg-[#dcece2]" />

                      <div className="space-y-5 p-6">
                        <div className="h-6 w-24 rounded-full bg-[#e8f2eb]" />
                        <div className="h-8 w-3/4 rounded-lg bg-[#e8f2eb]" />
                        <div className="h-4 w-full rounded bg-[#edf4ef]" />
                        <div className="h-4 w-2/3 rounded bg-[#edf4ef]" />
                        <div className="h-12 rounded-xl bg-[#e8f2eb]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : quizzes.length === 0 ? (
                /* Empty state */
                <div className="mt-8 rounded-[28px] border border-dashed border-[#c5dbcd] bg-white px-6 py-16 text-center">

                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eaf5ee] text-[#126b5b]">
                    <ClipboardList size={29} />
                  </div>

                  <h3 className="mt-5 font-display text-2xl font-bold text-[#12251f]">
                    No quizzes available yet
                  </h3>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-[#71867b]">
                    New practice quizzes will appear here as soon as
                    they are published by the LearnPathshala editorial team.
                  </p>

                  <button
                    type="button"
                    onClick={() => void loadQuizzes()}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#126b5b] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0e584c]"
                  >
                    <RefreshCcw size={15} />
                    Refresh quizzes
                  </button>
                </div>
              ) : (
                /* Responsive quiz grid */
                <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">

                  {quizzes.map((quiz, index) => (
                    <article
                      key={quiz.id}
                      className="group relative flex h-full flex-col overflow-hidden rounded-[26px] border border-[#dce9e1] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#a7cdb5] hover:shadow-[0_18px_45px_rgba(18,65,49,0.10)]"
                    >
                      {/* Top accent */}
                      <div className="h-1.5 w-full bg-gradient-to-r from-[#126b5b] via-[#2b9c82] to-[#b8d9c3]" />

                      <div className="flex flex-1 flex-col p-6 sm:p-7">

                        {/* Category and icon */}
                        <div className="flex items-center justify-between gap-3">

                          <span className="rounded-full bg-[#e1f0e7] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#126b5b]">
                            {quiz.category || 'General'}
                          </span>

                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#eef8f1] text-[#126b5b] transition group-hover:bg-[#126b5b] group-hover:text-white">
                            <ClipboardList size={20} />
                          </div>
                        </div>

                        {/* Quiz number */}
                        <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9aac9f]">
                          Practice test {String(index + 1).padStart(2, '0')}
                        </p>

                        {/* Title */}
                        <h3 className="mt-2 line-clamp-2 min-h-[64px] font-display text-[25px] font-bold leading-tight tracking-[-0.035em] text-[#12251f]">
                          {quiz.title}
                        </h3>

                        {/* Description */}
                        <p className="mt-3 line-clamp-3 min-h-[66px] text-sm leading-6 text-[#71867b]">
                          {quiz.description ||
                            'Test your knowledge and improve your exam preparation with this practice quiz.'}
                        </p>

                        {/* Date */}
                        <div className="mt-5 flex items-center gap-2 text-xs text-[#91a398]">
                          <Clock3 size={14} />
                          {formatDate(quiz.published_at)}
                        </div>

                        {/* Button */}
                        <div className="mt-auto border-t border-[#edf3ef] pt-5">
                          <button
                            type="button"
                            onClick={() => start(quiz)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#126b5b] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#0e584c] focus:outline-none focus:ring-4 focus:ring-[#e1f0e7]"
                          >
                            Start quiz
                            <ArrowUpRight
                              size={17}
                              className="transition-transform group-hover:translate-x-1"
                            />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Bottom information */}
            <section className="mt-12 grid gap-4 md:grid-cols-3">

              <InfoCard
                icon={<BookOpen size={20} />}
                title="Learn by practising"
                description="Improve your knowledge with regular practice."
              />

              <InfoCard
                icon={<Trophy size={20} />}
                title="Check your performance"
                description="Get your score immediately after submitting."
              />

              <InfoCard
                icon={<ShieldCheck size={20} />}
                title="Track your attempts"
                description="Your submitted results are saved for review."
              />
            </section>
          </>
        )}
      </div>
    </main>
  );
}

// ==========================================
// INFORMATION CARD
// ==========================================

function InfoCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-4 rounded-2xl border border-[#dce9e1] bg-white p-5">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf5ee] text-[#126b5b]">
        {icon}
      </div>

      <div>
        <h3 className="text-sm font-bold text-[#244b3a]">
          {title}
        </h3>

        <p className="mt-1 text-xs leading-5 text-[#82958b]">
          {description}
        </p>
      </div>
    </div>
  );
}

// ==========================================
// QUIZ RUNNER
// ==========================================

function QuizRunner({
  quiz,
  onExit,
}: {
  quiz: Quiz;
  onExit: () => void;
}) {
  const [stage, setStage] = useState<
    'details' | 'quiz' | 'result'
  >('details');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [detailsError, setDetailsError] = useState('');

  const [questions, setQuestions] = useState<PublicQuizQuestion[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState(true);
  const [questionsError, setQuestionsError] = useState('');

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizResult | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Load questions without correct_option.
  useEffect(() => {
    let active = true;

    const loadQuestions = async () => {
      setQuestionsLoading(true);
      setQuestionsError('');

      const { data, error } = await supabase
        .from('quiz_questions')
        .select(`
          id,
          quiz_id,
          question_text,
          option_a,
          option_b,
          option_c,
          option_d,
          position
        `)
        .eq('quiz_id', quiz.id)
        .order('position', { ascending: true });

      if (!active) return;

      if (error) {
        console.error('Question loading error:', error);
        setQuestionsError(
          error.message || 'Could not load questions.'
        );
        setQuestions([]);
      } else {
        setQuestions((data as PublicQuizQuestion[]) ?? []);
      }

      setQuestionsLoading(false);
    };

    void loadQuestions();

    return () => {
      active = false;
    };
  }, [quiz.id]);

  const answeredCount = Object.keys(answers).length;

  const progress = useMemo(() => {
    if (!questions.length) return 0;

    return Math.round(
      (answeredCount / questions.length) * 100
    );
  }, [answeredCount, questions.length]);

  // Start quiz.
  const begin = () => {
    if (questionsLoading) return;

    if (questions.length === 0) {
      setDetailsError('No questions are available in this quiz.');
      return;
    }

    if (name.trim().length < 2) {
      setDetailsError('Please enter your full name.');
      return;
    }

    if (!/^[0-9]{10}$/.test(phone.trim())) {
      setDetailsError('Please enter a valid 10-digit phone number.');
      return;
    }

    setDetailsError('');
    setStage('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Select answer.
  const selectAnswer = (
    questionId: string,
    key: QuizOptionKey
  ) => {
    setAnswers((current) => ({
      ...current,
      [questionId]: key,
    }));
  };

  // Submit quiz.
  const submit = async () => {
    if (submitting) return;

    if (answeredCount === 0) {
      setSubmitError('Please answer at least one question before submitting.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');

    try {
      const { data, error } = await supabase.rpc(
        'submit_quiz_attempt',
        {
          p_quiz_id: quiz.id,
          p_student_name: name.trim(),
          p_student_phone: phone.trim(),
          p_answers: answers,
        }
      );

      if (error) {
        console.error('Quiz submission error:', error);
        setSubmitError(error.message || 'Could not save your attempt.');
        return;
      }

      const response = Array.isArray(data) ? data[0] : data;

      if (
        !response ||
        typeof response.score !== 'number' ||
        typeof response.total !== 'number'
      ) {
        console.error('Unexpected quiz result:', data);

        setSubmitError(
          'The quiz was submitted, but the result format was unexpected.'
        );
        return;
      }

      setResult({
        score: response.score,
        total: response.total,
      });

      setStage('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error('Unexpected submission error:', error);
      setSubmitError('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Restart quiz.
  const restart = () => {
    setAnswers({});
    setResult(null);
    setSubmitError('');
    setDetailsError('');
    setStage('details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto max-w-[950px]">

      {/* Back */}
      <button
        type="button"
        onClick={() => {
          if (stage === 'quiz') {
            setStage('details');
          } else {
            onExit();
          }
        }}
        className="inline-flex items-center gap-2 rounded-lg text-sm font-bold text-[#126b5b] transition hover:gap-3"
      >
        <ArrowLeft size={17} />
        {stage === 'quiz' ? 'Back to details' : 'All quizzes'}
      </button>

      {/* Main panel */}
      <div className="mt-6 overflow-hidden rounded-[28px] border border-[#dce9e1] bg-white shadow-[0_15px_45px_rgba(18,65,49,0.05)]">

        {/* Top header */}
        <div className="border-b border-[#edf3ef] bg-gradient-to-br from-[#f1f8f3] to-white px-6 py-8 sm:px-9">

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#e1f0e7] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#126b5b]">
              {quiz.category}
            </span>

            {stage !== 'details' && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#71867b]">
                <ClipboardList size={14} />
                {questions.length} Questions
              </span>
            )}
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.04em] text-[#12251f] sm:text-4xl">
            {quiz.title}
          </h1>

          {quiz.description && stage === 'details' && (
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[#71867b]">
              {quiz.description}
            </p>
          )}
        </div>

        <div className="p-6 sm:p-9">

          {/* Loading */}
          {questionsLoading && stage === 'details' && (
            <div className="rounded-2xl bg-[#f1f8f3] p-6 text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[#cce5d5] border-t-[#126b5b]" />
              <p className="mt-3 text-sm font-medium text-[#527066]">
                Preparing your quiz...
              </p>
            </div>
          )}

          {/* Question error */}
          {questionsError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {questionsError}
            </div>
          )}

          {/* Student details */}
          {stage === 'details' &&
            !questionsLoading &&
            !questionsError && (
              <div className="mx-auto max-w-xl">

                <div className="mb-7 flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#eaf5ee] text-[#126b5b]">
                    <User size={21} />
                  </div>

                  <div>
                    <h2 className="text-lg font-bold text-[#244b3a]">
                      Before you begin
                    </h2>

                    <p className="mt-1 text-sm leading-6 text-[#82958b]">
                      Enter your details to start the quiz.
                      Your attempt will be saved with your result.
                    </p>
                  </div>
                </div>

                {questions.length === 0 ? (
                  <div className="rounded-xl bg-[#fff6f5] p-4 text-sm text-[#9a3e3c]">
                    This quiz currently has no questions.
                    Please check back later.
                  </div>
                ) : (
                  <div className="space-y-5">

                    <label className="block">
                      <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">
                        <User size={14} />
                        Full name
                      </span>

                      <input
                        type="text"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Enter your full name"
                        autoComplete="name"
                        maxLength={100}
                        className="h-13 w-full rounded-xl border border-[#dce9e1] bg-[#fbfdfb] px-4 py-3 text-sm outline-none transition focus:border-[#68a78c] focus:ring-4 focus:ring-[#e1f0e7]"
                      />
                    </label>

                    <label className="block">
                      <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#587366]">
                        <Phone size={14} />
                        Phone number
                      </span>

                      <input
                        type="tel"
                        value={phone}
                        onChange={(event) =>
                          setPhone(
                            event.target.value
                              .replace(/[^0-9]/g, '')
                              .slice(0, 10)
                          )
                        }
                        placeholder="Enter 10-digit mobile number"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        maxLength={10}
                        className="h-13 w-full rounded-xl border border-[#dce9e1] bg-[#fbfdfb] px-4 py-3 text-sm outline-none transition focus:border-[#68a78c] focus:ring-4 focus:ring-[#e1f0e7]"
                      />
                    </label>

                    {detailsError && (
                      <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                        {detailsError}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={begin}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#126b5b] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#0e584c] focus:outline-none focus:ring-4 focus:ring-[#e1f0e7]"
                    >
                      Start the quiz
                      <ArrowUpRight size={17} />
                    </button>

                    <p className="flex items-center justify-center gap-2 text-center text-xs text-[#91a398]">
                      <ShieldCheck size={14} />
                      Your details are used to save your quiz attempt.
                    </p>
                  </div>
                )}
              </div>
            )}

          {/* Quiz questions */}
          {stage === 'quiz' && (
            <div>

              {/* Progress */}
              <div className="rounded-2xl bg-[#f3f8f4] p-5">

                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#527066]">
                      Your progress
                    </p>

                    <p className="mt-1 text-sm font-semibold text-[#244b3a]">
                      {answeredCount} of {questions.length} answered
                    </p>
                  </div>

                  <span className="text-2xl font-bold text-[#126b5b]">
                    {progress}%
                  </span>
                </div>

                <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[#dce9e1]">
                  <div
                    className="h-full rounded-full bg-[#2b9c82] transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* Questions */}
              <div className="mt-7 space-y-6">

                {questions.map((question, index) => (
                  <fieldset
                    key={question.id}
                    className="rounded-2xl border border-[#dce9e1] bg-white p-5 transition hover:border-[#b8d6c2] sm:p-6"
                  >
                    <legend className="px-2">
                      <span className="rounded-full bg-[#e1f0e7] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#126b5b]">
                        Question {index + 1}
                      </span>
                    </legend>

                    <p className="mt-2 text-base font-bold leading-7 text-[#1b3d30] sm:text-lg">
                      {question.question_text}
                    </p>

                    <div className="mt-5 grid gap-3 sm:grid-cols-2">

                      {optionKeys.map((key) => {
                        const optionText = getOptionText(question, key);
                        const picked = answers[question.id] === key;

                        return (
                          <label
                            key={key}
                            className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm transition ${
                              picked
                                ? 'border-[#126b5b] bg-[#e6f3eb] text-[#12251f] shadow-sm'
                                : 'border-[#e2ece5] bg-[#fbfdfb] text-[#526d60] hover:border-[#a7cdb5] hover:bg-[#f5faf6]'
                            }`}
                          >
                            <input
                              type="radio"
                              name={question.id}
                              value={key}
                              checked={picked}
                              onChange={() =>
                                selectAnswer(question.id, key)
                              }
                              className="sr-only"
                            />

                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                                picked
                                  ? 'bg-[#126b5b] text-white'
                                  : 'bg-[#eaf5ee] text-[#126b5b]'
                              }`}
                            >
                              {optionLabels[key]}
                            </span>

                            <span className="flex-1 font-medium leading-6">
                              {optionText}
                            </span>

                            {picked && (
                              <CheckCircle2
                                size={17}
                                className="shrink-0 text-[#126b5b]"
                              />
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>

              {/* Submit error */}
              {submitError && (
                <div className="mt-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <XCircle size={17} className="mt-0.5 shrink-0" />
                  {submitError}
                </div>
              )}

              {/* Submit section */}
              <div className="mt-8 flex flex-col gap-4 border-t border-[#e5eee8] pt-6 sm:flex-row sm:items-center sm:justify-between">

                <div>
                  <p className="text-sm font-semibold text-[#527066]">
                    {answeredCount === questions.length
                      ? 'All questions answered!'
                      : `${questions.length - answeredCount} questions remaining`}
                  </p>

                  <p className="mt-1 text-xs text-[#91a398]">
                    You can submit even if some questions are unanswered.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void submit()}
                  disabled={submitting || answeredCount === 0}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#126b5b] px-7 py-4 text-sm font-bold text-white transition hover:bg-[#0e584c] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? 'Submitting...'
                    : 'Submit quiz'}

                  {!submitting && <ArrowRight size={17} />}
                </button>
              </div>
            </div>
          )}

          {/* Result */}
          {stage === 'result' && result && (
            <div className="mx-auto max-w-xl py-5 text-center">

              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#e1f0e7] text-[#126b5b]">
                <PartyPopper size={42} />
              </div>

              <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#16816d]">
                Quiz completed
              </p>

              <h2 className="mt-3 font-display text-4xl font-bold tracking-[-0.04em] text-[#12251f]">
                Well done, {name.trim().split(' ')[0]}!
              </h2>

              <p className="mt-3 text-sm leading-7 text-[#71867b]">
                Your attempt has been saved successfully.
                Keep practising to improve your performance.
              </p>

              {/* Score */}
              <div className="mt-8 rounded-3xl border border-[#cbe5d5] bg-[#f1f8f3] p-7">

                <div className="flex items-center justify-center gap-2 text-sm font-bold text-[#527066]">
                  <Trophy size={19} className="text-[#dba73f]" />
                  Your score
                </div>

                <div className="mt-3">
                  <span className="font-display text-6xl font-bold tracking-tight text-[#126b5b]">
                    {result.score}
                  </span>

                  <span className="ml-2 text-xl font-semibold text-[#82958b]">
                    / {result.total}
                  </span>
                </div>

                <div className="mx-auto mt-5 h-2.5 max-w-xs overflow-hidden rounded-full bg-[#dce9e1]">
                  <div
                    className="h-full rounded-full bg-[#2b9c82]"
                    style={{
                      width: `${
                        result.total
                          ? (result.score / result.total) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>

                <p className="mt-4 text-sm font-bold text-[#24765c]">
                  {result.total
                    ? Math.round(
                        (result.score / result.total) * 100
                      )
                    : 0}
                  % correct answers
                </p>
              </div>

              {/* Actions */}
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">

                <button
                  type="button"
                  onClick={restart}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#cbe5d5] px-6 py-3.5 text-sm font-bold text-[#126b5b] transition hover:bg-[#eef8f1]"
                >
                  <RefreshCcw size={16} />
                  Try again
                </button>

                <button
                  type="button"
                  onClick={onExit}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#126b5b] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#0e584c]"
                >
                  Back to quizzes
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
