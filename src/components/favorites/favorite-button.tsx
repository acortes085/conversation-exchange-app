"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

type Props = {
  otherId: string;
  initial: boolean;
  /** "icon": corazón flotante para tarjetas · "full": botón con texto para el perfil */
  variant?: "icon" | "full";
};

export function FavoriteButton({ otherId, initial, variant = "icon" }: Props) {
  const router = useRouter();
  const [fav, setFav] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    const next = !fav;
    setFav(next); // optimista

    const supabase = createClient();
    const { error } = next
      ? await supabase.from("favorites").insert({ favorite_id: otherId })
      : await supabase.from("favorites").delete().eq("favorite_id", otherId);

    // 23505 = ya era favorito: el estado deseado ya se cumple
    if (error && error.code !== "23505") {
      setFav(!next);
      console.error("favoritos:", error);
      const missing = error.code === "42P01" || error.code === "PGRST205";
      toast.error(
        missing
          ? "Falta crear las tablas: ejecuta supabase/favorites.sql en Supabase."
          : `No se pudo actualizar tus favoritos (${error.code ?? "error"}: ${error.message})`
      );
    } else {
      toast.success(next ? "Añadido a favoritos" : "Quitado de favoritos");
      router.refresh();
    }
    setBusy(false);
  }

  const label = fav ? "Quitar de favoritos" : "Añadir a favoritos";
  const heart = <Heart className={cn("size-4", fav && "fill-red-500 text-red-500")} />;

  if (variant === "full") {
    return (
      <Button type="button" variant="outline" onClick={toggle} disabled={busy} aria-pressed={fav} className="gap-2">
        {heart} {fav ? "En favoritos" : "Favorito"}
      </Button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={fav}
      aria-label={label}
      title={label}
      className="grid size-8 place-items-center rounded-full bg-card/90 text-muted-foreground shadow-sm ring-1 ring-border transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
    >
      {heart}
    </button>
  );
}
