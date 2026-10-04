-- Reset participant accounts before a fresh round of the study. Run in Supabase → SQL Editor.
-- 1) Every account becomes a plain participant again, EXCEPT the researcher emails listed below.
--    Replace the placeholder with your own researcher email(s) first, or you will lock yourself out of /admin.
-- 2) Calibration dates on profiles are cleared.
-- Participant numbers, groups and recordings live in each lab browser: reset those on the researcher dashboard
-- ("Reset participants on this machine"), on every lab machine.

BEGIN;

DELETE FROM public.user_roles ur
USING auth.users u
WHERE ur.user_id = u.id
  AND lower(u.email) NOT IN (lower('REPLACE_WITH_RESEARCHER_EMAIL'));

UPDATE public.profiles SET calibrated_at = NULL, updated_at = now();

-- Check: only your researcher account(s) should be listed
SELECT u.email, ur.role FROM public.user_roles ur JOIN auth.users u ON u.id = ur.user_id;

COMMIT;
