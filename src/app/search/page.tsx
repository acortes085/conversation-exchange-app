import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProfileCard } from "@/components/profile/profile-card";
import { SearchFilters } from "@/components/search/search-filters";
import { createClient } from "@/lib/supabase/server";
import type { Profile, ProfileLanguage } from "@/types";

const PAGE_SIZE = 24;
type SP = Promise<Record<string, string | undefined>>;

const num = (s?: string) => (s && !Number.isNaN(Number(s)) ? Number(s) : null);

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const page = Math.max(1, num(sp.page) ?? 1);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("search_profiles", {
    p_native: sp.native || null,
    p_learning: sp.learning || null,
    p_level_min: sp.level_min || null,
    p_level_max: sp.level_max || null,
    p_country: sp.country || null,
    p_state: sp.state || null,
    p_city: sp.city || null,
    p_timezone: sp.timezone || null,
    p_mode: sp.mode || null,
    p_chat_app: sp.chat_app || null,
    p_gender: sp.gender || null,
    p_age_min: num(sp.age_min),
    p_age_max: num(sp.age_max),
    p_keyword: sp.q || null,
    p_sort: sp.sort || "recent",
    p_limit: PAGE_SIZE + 1, // uno extra para saber si hay página siguiente
    p_offset: (page - 1) * PAGE_SIZE,
  });

  const rows = (data ?? []) as Profile[];
  const hasNext = rows.length > PAGE_SIZE;
  const profiles = rows.slice(0, PAGE_SIZE);

  const langsByProfile = new Map<string, ProfileLanguage[]>();
  if (profiles.length) {
    const { data: langs } = await supabase
      .from("profile_languages")
      .select("*")
      .in("profile_id", profiles.map((p) => p.id));
    (langs as ProfileLanguage[] | null)?.forEach((l) => {
      langsByProfile.set(l.profile_id, [...(langsByProfile.get(l.profile_id) ?? []), l]);
    });
  }

  const favoriteIds = new Set<string>();
  if (profiles.length) {
    const { data: favs } = await supabase
      .from("favorites")
      .select("favorite_id")
      .in("favorite_id", profiles.map((p) => p.id));
    favs?.forEach((f) => favoriteIds.add(f.favorite_id));
  }

  const pageHref = (p: number) => {
    const q = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]);
    q.set("page", String(p));
    return `/search?${q.toString()}`;
  };

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Encuentra tu compañero de idiomas</h1>
        <p className="text-sm text-muted-foreground">Filtra por idioma, lugar y modalidad.</p>
      </div>

      <SearchFilters />

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          No se pudo cargar la búsqueda. Inténtalo de nuevo.
        </p>
      )}

      {profiles.length === 0 && !error ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-16 text-center">
          <SearchX className="size-8 text-muted-foreground" />
          <p className="font-medium">No hay resultados</p>
          <p className="text-sm text-muted-foreground">Prueba con menos filtros.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {profiles.map((p) => (
            <ProfileCard
              key={p.id}
              profile={p}
              languages={langsByProfile.get(p.id) ?? []}
              isFavorite={favoriteIds.has(p.id)}
            />
          ))}
        </div>
      )}

      {(page > 1 || hasNext) && (
        <div className="flex justify-center gap-2">
          {page > 1 && (
            <Button nativeButton={false} render={<Link href={pageHref(page - 1)} />} variant="outline">Anterior</Button>
          )}
          {hasNext && (
            <Button nativeButton={false} render={<Link href={pageHref(page + 1)} />} variant="outline">Siguiente</Button>
          )}
        </div>
      )}
    </main>
  );
}
