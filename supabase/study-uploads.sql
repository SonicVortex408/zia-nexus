-- Central study recordings: every lab browser uploads its session events here so researchers see all participants.
-- Run once in Supabase → SQL Editor (also included at the end of setup.sql). Safe to re-run.
CREATE TABLE IF NOT EXISTS public.study_uploads (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id text NOT NULL,
  participant_id text,
  role text,
  n integer NOT NULL,
  events jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS study_uploads_participant_idx ON public.study_uploads (participant_id);
CREATE INDEX IF NOT EXISTS study_uploads_session_idx ON public.study_uploads (session_id);

GRANT SELECT, INSERT, DELETE ON public.study_uploads TO authenticated;
GRANT ALL ON public.study_uploads TO service_role;
ALTER TABLE public.study_uploads ENABLE ROW LEVEL SECURITY;

-- participants (and researchers) add their own recordings
DROP POLICY IF EXISTS "Upload own recordings" ON public.study_uploads;
CREATE POLICY "Upload own recordings" ON public.study_uploads FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND n <= 1000);
-- only researchers read them (participants see their own summary from the copy in their browser)
DROP POLICY IF EXISTS "Researchers read recordings" ON public.study_uploads;
CREATE POLICY "Researchers read recordings" ON public.study_uploads FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'researcher'));
-- withdrawal: a participant deletes their own uploads; researchers can delete on request
DROP POLICY IF EXISTS "Delete own recordings" ON public.study_uploads;
CREATE POLICY "Delete own recordings" ON public.study_uploads FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'researcher'));
