/*
# Create quizzes, quiz questions, and student attempts

1. New Tables
- `quizzes` — one row per quiz. Holds title, description, category, status ('draft' | 'published'), published_at, created_by (defaults to the signed-in editor), timestamps.
- `quiz_questions` — multiple-choice questions belonging to a quiz (deleted with their quiz). Four text options, one correct option ('a'–'d'), and a position for ordering.
- `quiz_attempts` — one row per student submission: student name, phone, score, total questions, and the answers they picked.

2. New Function
- `submit_quiz_attempt(p_quiz_id, p_student_name, p_student_phone, p_answers)` — SECURITY DEFINER function students call to submit a quiz. It validates the student details, checks the quiz is published, scores the answers against the correct options server-side (correct answers are never sent to the browser), saves the attempt, and returns the score and total.

3. Security
- RLS enabled on all three tables.
- `quizzes`: anon and editors can read published quizzes; editors can read all and create/update/delete (single shared editorial desk).
- `quiz_questions`: readable only for quizzes the reader may see; editors manage them fully. Anon gets column-level SELECT only — the correct_option column is NOT readable by anon, so students cannot cheat via the browser.
- `quiz_attempts`: editors can read (performance review) and delete; students cannot read attempts at all. Students only submit through the scoring function above.
- Explicit grants for anon/authenticated, including column-scoped write grants so ownership/audit columns are not client-writable.

4. Seed
- One published starter quiz ("Current affairs starter quiz") with five general current-affairs questions so the quiz page is usable immediately.
*/

CREATE TABLE IF NOT EXISTS public.quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'National',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at timestamptz,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  option_a text NOT NULL,
  option_b text NOT NULL,
  option_c text NOT NULL,
  option_d text NOT NULL,
  correct_option text NOT NULL CHECK (correct_option IN ('a', 'b', 'c', 'd')),
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  student_name text NOT NULL,
  student_phone text NOT NULL,
  score integer NOT NULL,
  total integer NOT NULL,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS quiz_questions_quiz_id_idx ON public.quiz_questions (quiz_id, position);
CREATE INDEX IF NOT EXISTS quiz_attempts_quiz_id_idx ON public.quiz_attempts (quiz_id, created_at DESC);

ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "quizzes_select" ON public.quizzes;
CREATE POLICY "quizzes_select" ON public.quizzes FOR SELECT
TO anon, authenticated
USING (status = 'published' OR created_by IS NULL OR created_by = auth.uid());

DROP POLICY IF EXISTS "quizzes_insert_editors" ON public.quizzes;
CREATE POLICY "quizzes_insert_editors" ON public.quizzes FOR INSERT
TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "quizzes_update_editors" ON public.quizzes;
CREATE POLICY "quizzes_update_editors" ON public.quizzes FOR UPDATE
TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "quizzes_delete_editors" ON public.quizzes;
CREATE POLICY "quizzes_delete_editors" ON public.quizzes FOR DELETE
TO authenticated USING (true);

DROP POLICY IF EXISTS "quiz_questions_select" ON public.quiz_questions;
CREATE POLICY "quiz_questions_select" ON public.quiz_questions FOR SELECT
TO anon, authenticated
USING (EXISTS (
  SELECT 1 FROM public.quizzes
  WHERE quizzes.id = quiz_questions.quiz_id
  AND (quizzes.status = 'published' OR quizzes.created_by IS NULL OR quizzes.created_by = auth.uid())
));

DROP POLICY IF EXISTS "quiz_questions_insert_editors" ON public.quiz_questions;
CREATE POLICY "quiz_questions_insert_editors" ON public.quiz_questions FOR INSERT
TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "quiz_questions_update_editors" ON public.quiz_questions;
CREATE POLICY "quiz_questions_update_editors" ON public.quiz_questions FOR UPDATE
TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "quiz_questions_delete_editors" ON public.quiz_questions;
CREATE POLICY "quiz_questions_delete_editors" ON public.quiz_questions FOR DELETE
TO authenticated USING (true);

DROP POLICY IF EXISTS "quiz_attempts_select_editors" ON public.quiz_attempts;
CREATE POLICY "quiz_attempts_select_editors" ON public.quiz_attempts FOR SELECT
TO authenticated USING (true);

DROP POLICY IF EXISTS "quiz_attempts_delete_editors" ON public.quiz_attempts;
CREATE POLICY "quiz_attempts_delete_editors" ON public.quiz_attempts FOR DELETE
TO authenticated USING (true);

GRANT SELECT ON public.quizzes TO anon, authenticated;
GRANT INSERT (title, description, category, status, published_at, updated_at) ON public.quizzes TO authenticated;
GRANT UPDATE (title, description, category, status, published_at, updated_at) ON public.quizzes TO authenticated;
GRANT DELETE ON public.quizzes TO authenticated;

GRANT SELECT (id, quiz_id, question_text, option_a, option_b, option_c, option_d, position) ON public.quiz_questions TO anon;
GRANT SELECT ON public.quiz_questions TO authenticated;
GRANT INSERT (id, quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option, position) ON public.quiz_questions TO authenticated;
GRANT UPDATE (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option, position) ON public.quiz_questions TO authenticated;
GRANT DELETE ON public.quiz_questions TO authenticated;

GRANT SELECT, DELETE ON public.quiz_attempts TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_quiz_attempt(p_quiz_id uuid, p_student_name text, p_student_phone text, p_answers jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_total integer;
  v_score integer := 0;
  v_attempt_id uuid;
  v_question record;
  v_answer text;
BEGIN
  IF p_student_name IS NULL OR length(trim(p_student_name)) < 2 OR length(trim(p_student_name)) > 80 THEN
    RAISE EXCEPTION 'Invalid name';
  END IF;
  IF p_student_phone IS NULL OR NOT trim(p_student_phone) ~ '^[0-9]{10}$' THEN
    RAISE EXCEPTION 'Invalid phone';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM quizzes WHERE id = p_quiz_id AND status = 'published') THEN
    RAISE EXCEPTION 'Quiz not available';
  END IF;
  SELECT count(*) INTO v_total FROM quiz_questions WHERE quiz_id = p_quiz_id;
  IF v_total = 0 THEN
    RAISE EXCEPTION 'Quiz not available';
  END IF;
  FOR v_question IN SELECT id, correct_option FROM quiz_questions WHERE quiz_id = p_quiz_id LOOP
    v_answer := NULL;
    IF jsonb_typeof(p_answers) = 'object' THEN
      v_answer := p_answers ->> v_question.id::text;
    END IF;
    IF lower(coalesce(v_answer, '')) = v_question.correct_option THEN
      v_score := v_score + 1;
    END IF;
  END LOOP;
  INSERT INTO quiz_attempts (quiz_id, student_name, student_phone, score, total, answers)
  VALUES (p_quiz_id, trim(p_student_name), trim(p_student_phone), v_score, v_total, coalesce(p_answers, '{}'::jsonb))
  RETURNING id INTO v_attempt_id;
  RETURN jsonb_build_object('attempt_id', v_attempt_id, 'score', v_score, 'total', v_total);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.submit_quiz_attempt(uuid, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_quiz_attempt(uuid, text, text, jsonb) TO anon, authenticated;

INSERT INTO public.quizzes (id, title, description, category, status, published_at)
VALUES ('6f1c2f3a-1111-4111-8111-000000000001', 'Current affairs starter quiz', 'Five quick questions drawn from the world of Indian current affairs. A gentle warm-up before the daily desk.', 'National', 'published', now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.quiz_questions (id, quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option, position) VALUES
('6f1c2f3a-2222-4222-8222-000000000001', '6f1c2f3a-1111-4111-8111-000000000001', 'Which institution decides the repo rate in India?', 'Securities and Exchange Board of India', 'Reserve Bank of India', 'NITI Aayog', 'Finance Commission', 'b', 0),
('6f1c2f3a-2222-4222-8222-000000000002', '6f1c2f3a-1111-4111-8111-000000000001', 'Nasha Mukt Sankalp Diwas is a pledge observed against which social problem?', 'Corruption', 'Drug abuse', 'Single-use plastic', 'Road accidents', 'b', 1),
('6f1c2f3a-2222-4222-8222-000000000003', '6f1c2f3a-1111-4111-8111-000000000001', 'Henna, which joined UNESCO''s intangible cultural heritage list, is traditionally used for what?', 'Body art during weddings and festivals', 'Waterproofing buildings', 'Industrial textile dyeing', 'Food packaging', 'a', 2),
('6f1c2f3a-2222-4222-8222-000000000004', '6f1c2f3a-1111-4111-8111-000000000001', 'The Union Budget of India is presented in Parliament by the—', 'Prime Minister', 'President of India', 'Union Finance Minister', 'RBI Governor', 'c', 3),
('6f1c2f3a-2222-4222-8222-000000000005', '6f1c2f3a-1111-4111-8111-000000000001', 'SEBI is the regulatory body for which sector in India?', 'Banking', 'Insurance', 'Telecom', 'Securities market', 'd', 4)
ON CONFLICT (id) DO NOTHING;
