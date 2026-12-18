import { ProfileForm } from "@/components/profile/profile-form";
import { createClient } from "@/lib/supabase/server";
import type { Profile, ProfileLanguage } from "@/types";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: langs }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user!.id).single<Profile>(),
    supabase.from("profile_languages").select("*").eq("profile_id", user!.id),
  ]);

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Completa tu perfil</h1>
        <p className="text-sm text-muted-foreground">
          Ya hemos tomado tu nombre y foto de Google. Dinos qué idiomas hablas y cuáles quieres practicar.
        </p>
      </div>
      <ProfileForm profile={profile!} languages={(langs ?? []) as ProfileLanguage[]} mode="onboarding" />
    </main>
  );
}
