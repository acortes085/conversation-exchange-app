import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { Bookmark, Heart, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeleteSavedSearch } from "@/components/favorites/delete-saved-search";
import { ProfileCard } from "@/components/profile/profile-card";
import { describeSearch } from "@/lib/saved-searches";
import { createClient } from "@/lib/supabase/server";
import type { Profile, ProfileLanguage } from "@/types";

type FavoriteRow = { favorite_id: string; created_at: string; profile: Profile | null };
type SavedSearch = { id: string; name: string; query: string; created_at: string };

export default async function FavoritesPage() {
  const supabase = await createClient();

  const [favRes, searchRes] = await Promise.all([
    supabase
      .from("favorites")
      .select("favorite_id, created_at, profile:profiles!favorites_favorite_id_fkey(*)")
      .order("created_at", { ascending: false }),
    supabase.from("saved_searches").select("id, name, query, created_at").order("created_at", { ascending: false }),
  ]);

  const favorites = ((favRes.data ?? []) as unknown as FavoriteRow[]).filter((f) => f.profile);
  const searches = (searchRes.data ?? []) as SavedSearch[];
  const failed = favRes.error || searchRes.error;

  const langsByProfile = new Map<string, ProfileLanguage[]>();
  if (favorites.length) {
    const { data: langs } = await supabase
      .from("profile_languages")
      .select("*")
      .in("profile_id", favorites.map((f) => f.favorite_id));
    (langs as ProfileLanguage[] | null)?.forEach((l) => {
      langsByProfile.set(l.profile_id, [...(langsByProfile.get(l.profile_id) ?? []), l]);
    });
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8">
      {failed && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          No se pudieron cargar tus favoritos. Si acabas de añadir esta función, ejecuta{" "}
          <code>supabase/favorites.sql</code> en el SQL Editor de Supabase.
        </p>
      )}

      <section className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Favoritos</h1>
          <p className="text-sm text-muted-foreground">Las personas que has guardado.</p>
        </div>

        {favorites.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-14 text-center">
            <Heart className="size-8 text-muted-foreground" />
            <p className="font-medium">Todavía no tienes favoritos</p>
            <p className="text-sm text-muted-foreground">Pulsa el corazón en un perfil para guardarlo aquí.</p>
            <Button nativeButton={false} render={<Link href="/search" />}>Buscar compañeros</Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.map((f) => (
              <ProfileCard
                key={f.favorite_id}
                profile={f.profile!}
                languages={langsByProfile.get(f.favorite_id) ?? []}
                isFavorite
              />
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Búsquedas guardadas</h2>
          <p className="text-sm text-muted-foreground">Vuelve a lanzar una búsqueda con un clic.</p>
        </div>

        {searches.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-10 text-center">
            <Bookmark className="size-7 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Aplica filtros en la búsqueda y pulsa «Guardar búsqueda».
            </p>
          </div>
        ) : (
          <ul className="flex flex-col divide-y rounded-xl border bg-card">
            {searches.map((s) => (
              <li key={s.id} className="flex items-center gap-3 p-3 pl-4">
                <Link href={`/search?${s.query}`} className="flex min-w-0 flex-1 items-center gap-3 hover:underline">
                  <Search className="size-4 shrink-0 text-primary" />
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{s.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {describeSearch(s.query)} ·{" "}
                      {formatDistanceToNow(new Date(s.created_at), { addSuffix: true, locale: es })}
                    </span>
                  </span>
                </Link>
                <DeleteSavedSearch id={s.id} name={s.name} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
