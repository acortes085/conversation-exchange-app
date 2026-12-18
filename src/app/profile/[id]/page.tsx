import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowLeftRight, Globe2, MapPin, Pencil } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ModeBadges } from "@/components/profile/mode-badges";
import { StarRating } from "@/components/profile/star-rating";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { StartChatButton } from "@/components/profile/start-chat-button";
import { ReviewDialog } from "@/components/reviews/review-dialog";
import { chatAppLabel, countryName, languageName } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import type { Profile, ProfileLanguage, Review } from "@/types";

type ReviewRow = Review & { reviewer: { full_name: string | null; avatar_url: string | null } | null };

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) notFound(); // el middleware ya redirige; esto es solo por tipos

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", id).single<Profile>();
  if (!profile) notFound();

  const isMe = user.id === id;
  const [a, b] = [user.id, id].sort(); // mismo orden que user_a < user_b

  const [{ data: langs }, { data: reviews }, { data: conv }, { data: fav }] = await Promise.all([
    supabase.from("profile_languages").select("*").eq("profile_id", id),
    supabase
      .from("reviews")
      .select("*, reviewer:profiles!reviews_reviewer_id_fkey(full_name, avatar_url)")
      .eq("reviewee_id", id)
      .order("created_at", { ascending: false }),
    isMe
      ? Promise.resolve({ data: null })
      : supabase.from("conversations").select("id").eq("user_a", a).eq("user_b", b).maybeSingle(),
    isMe
      ? Promise.resolve({ data: null })
      : supabase.from("favorites").select("favorite_id").eq("favorite_id", id).maybeSingle(),
  ]);

  const languages = (langs ?? []) as ProfileLanguage[];
  const native = languages.filter((l) => l.kind === "native");
  const learning = languages.filter((l) => l.kind === "learning");
  const reviewList = (reviews ?? []) as unknown as ReviewRow[];
  const mine = reviewList.find((r) => r.reviewer_id === user.id) ?? null;
  const canReview = !isMe && !!conv;
  const place = [profile.city, profile.state, countryName(profile.country)].filter(Boolean).join(", ");
  const age = profile.birth_year ? new Date().getFullYear() - profile.birth_year : null;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <section className="flex flex-col gap-5 rounded-xl border bg-card p-6">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar className="size-20">
            <AvatarImage src={profile.avatar_url ?? undefined} alt="" />
            <AvatarFallback className="text-2xl">{(profile.full_name ?? "?").charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h1 className="text-2xl font-bold tracking-tight">
              {profile.full_name ?? "Usuario"}
              {age && <span className="ml-2 text-base font-normal text-muted-foreground">{age} años</span>}
            </h1>
            {place && (
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="size-4" /> {place}
              </p>
            )}
            {profile.timezone && (
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Globe2 className="size-4" /> {profile.timezone.replace(/_/g, " ")}
              </p>
            )}
            <StarRating value={Number(profile.rating_avg)} count={profile.reviews_count} size="md" />
          </div>
          <div className="flex flex-wrap gap-2">
            {isMe ? (
              <Button nativeButton={false} render={<Link href="/settings/profile" />} variant="outline" className="gap-2">
                <Pencil className="size-4" /> Editar perfil
              </Button>
            ) : (
              <>
                <StartChatButton otherId={id} />
                <FavoriteButton otherId={id} initial={!!fav} variant="full" />
                {canReview && (
                  <ReviewDialog
                    reviewerId={user.id}
                    revieweeId={id}
                    revieweeName={profile.full_name ?? "este usuario"}
                    existing={mine ? { id: mine.id, rating: mine.rating, comment: mine.comment } : null}
                  />
                )}
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3 rounded-lg bg-muted/60 p-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Enseña</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {native.map((l) => (
                <Badge key={l.language_code} variant="secondary">{languageName(l.language_code)}</Badge>
              ))}
            </div>
          </div>
          <ArrowLeftRight className="mt-5 size-5 text-emerald-600" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Aprende</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {learning.map((l) => (
                <Badge key={l.language_code} variant="outline">
                  {languageName(l.language_code)} · {l.level}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <ModeBadges modes={profile.modes} />
          {profile.modes.includes("online") && profile.chat_apps.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Usa: {profile.chat_apps.map(chatAppLabel).join(", ")}
            </p>
          )}
        </div>

        {profile.bio && <p className="whitespace-pre-line text-sm leading-relaxed">{profile.bio}</p>}

        {profile.interests.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {profile.interests.map((i) => (
              <Badge key={i} variant="outline">{i}</Badge>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Reseñas ({reviewList.length})</h2>
        {!isMe && !canReview && (
          <p className="text-sm text-muted-foreground">
            Podrás dejar una reseña después de iniciar una conversación con esta persona.
          </p>
        )}
        {reviewList.length === 0 && <p className="text-sm text-muted-foreground">Todavía no hay reseñas.</p>}
        {reviewList.map((r) => (
          <article key={r.id} className="flex gap-3 rounded-xl border bg-card p-4">
            <Avatar className="size-9">
              <AvatarImage src={r.reviewer?.avatar_url ?? undefined} alt="" />
              <AvatarFallback>{(r.reviewer?.full_name ?? "?").charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-x-3">
                <Link href={`/profile/${r.reviewer_id}`} className="text-sm font-medium hover:underline">
                  {r.reviewer?.full_name ?? "Usuario"}
                </Link>
                <StarRating value={r.rating} />
                <span className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(r.created_at), { addSuffix: true, locale: es })}
                </span>
              </div>
              {r.comment && <p className="text-sm">{r.comment}</p>}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
