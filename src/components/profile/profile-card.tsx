import Link from "next/link";
import { ArrowLeftRight, MapPin } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { ModeBadges } from "@/components/profile/mode-badges";
import { StarRating } from "@/components/profile/star-rating";
import { countryName, languageName } from "@/lib/constants";
import type { Profile, ProfileLanguage } from "@/types";

export function ProfileCard({
  profile,
  languages,
  isFavorite,
}: {
  profile: Profile;
  languages: ProfileLanguage[];
  /** Si se indica, muestra el botón de favoritos. */
  isFavorite?: boolean;
}) {
  const native = languages.filter((l) => l.kind === "native");
  const learning = languages.filter((l) => l.kind === "learning");
  const place = [profile.city, countryName(profile.country)].filter(Boolean).join(", ");

  return (
    <div className="relative">
    <Link href={`/profile/${profile.id}`} className="group block focus-visible:outline-none">
      <Card className="h-full gap-4 p-5 transition group-hover:border-primary/50 group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring">
        <div className="flex items-center gap-3 pr-9">
          <Avatar className="size-12">
            <AvatarImage src={profile.avatar_url ?? undefined} alt="" />
            <AvatarFallback>{(profile.full_name ?? "?").charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h3 className="truncate font-semibold">{profile.full_name ?? "Usuario"}</h3>
            {place && (
              <p className="flex items-center gap-1 truncate text-sm text-muted-foreground">
                <MapPin className="size-3.5 shrink-0" /> {place}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2 rounded-lg bg-muted/60 p-3 text-sm">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Enseña</p>
            <p className="font-medium">{native.map((l) => languageName(l.language_code)).join(", ") || "—"}</p>
          </div>
          <ArrowLeftRight className="mt-4 size-4 text-emerald-600" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Aprende</p>
            <p className="font-medium">
              {learning.length
                ? learning.map((l) => `${languageName(l.language_code)} ${l.level ?? ""}`.trim()).join(", ")
                : "—"}
            </p>
          </div>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <ModeBadges modes={profile.modes} />
          <StarRating value={Number(profile.rating_avg)} count={profile.reviews_count} />
        </div>
      </Card>
    </Link>
      {isFavorite !== undefined && (
        <div className="absolute right-3 top-3">
          <FavoriteButton otherId={profile.id} initial={isFavorite} />
        </div>
      )}
    </div>
  );
}
