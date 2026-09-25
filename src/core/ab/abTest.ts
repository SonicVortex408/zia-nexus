import { supabase } from "@/integrations/supabase/client";

export type StudyGroup = "adaptive" | "baseline";

/** Persistent A/B assignment, randomised at signup and stored on the user's profile. */
export async function getStudyGroup(): Promise<StudyGroup> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return "baseline";
  const { data } = await supabase.from("profiles").select("study_group").eq("id", u.user.id).maybeSingle();
  return (data?.study_group as StudyGroup) ?? "baseline";
}
// TODO(core): analytics tracking per group (task time, errors, SUS).
