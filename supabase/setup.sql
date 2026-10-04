-- NEXUS / ZIA database setup for a self-managed Supabase project.
-- Paste into Supabase → SQL Editor → Run. Safe to re-run (idempotent).
-- Same schema as drizzle/migrations/0000 + 0001 (profiles with study group, researcher roles, has_role()).

-- ── profiles ────────────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE public.study_group AS ENUM ('adaptive', 'baseline');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY,
  display_name text,
  avatar_url text,
  study_group public.study_group NOT NULL DEFAULT 'adaptive',
  calibrated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url, study_group)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    CASE WHEN random() < 0.5 THEN 'adaptive'::public.study_group ELSE 'baseline'::public.study_group END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── researcher roles ────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('researcher');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can read their own roles" ON public.user_roles;
CREATE POLICY "Users can read their own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

DROP POLICY IF EXISTS "Researchers can read all profiles" ON public.profiles;
CREATE POLICY "Researchers can read all profiles" ON public.profiles FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'researcher'));

-- ── make yourself a researcher (run AFTER you have signed in to the app once) ──
-- INSERT INTO public.user_roles (user_id, role)
-- SELECT id, 'researcher' FROM auth.users WHERE email = 'you@example.com'
-- ON CONFLICT DO NOTHING;

-- ── central study recordings (see study-uploads.sql) ──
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
