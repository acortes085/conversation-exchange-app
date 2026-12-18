"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BookmarkPlus, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { describeSearch, searchQueryFrom } from "@/lib/saved-searches";

/** Guarda los filtros que hay ahora mismo en el formulario (no hace falta pulsar «Buscar» antes). */
export function SaveSearchButton({ values }: { values: Record<string, string> }) {
  const router = useRouter();
  const query = searchQueryFrom(new URLSearchParams(values));
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  function start() {
    setName(describeSearch(query).slice(0, 80));
    setOpen(true);
  }

  async function save() {
    const trimmed = name.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    const { error } = await createClient().from("saved_searches").insert({ name: trimmed, query });
    setBusy(false);
    if (error?.code === "23505") {
      toast.info("Ya tenías guardada esta búsqueda.");
    } else if (error) {
      console.error("búsquedas guardadas:", error);
      toast.error(
        error.code === "42P01" || error.code === "PGRST205"
          ? "Falta crear las tablas: ejecuta supabase/favorites.sql en Supabase."
          : `No se pudo guardar la búsqueda (${error.code ?? "error"}: ${error.message})`
      );
      return;
    } else {
      toast.success("Búsqueda guardada");
    }
    setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <Button type="button" variant="outline" onClick={start} disabled={!query} className="gap-1.5">
        <BookmarkPlus className="size-4" /> Guardar búsqueda
      </Button>
    );
  }

  return (
    <div className="flex flex-1 items-center gap-2">
      <Input
        autoFocus
        value={name}
        maxLength={80}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          // Enter guarda esta búsqueda; no debe enviar el formulario de filtros
          if (e.key === "Enter") {
            e.preventDefault();
            e.stopPropagation();
            void save();
          }
        }}
        aria-label="Nombre de la búsqueda"
        className="max-w-xs"
      />
      <Button type="button" onClick={save} disabled={busy || !name.trim()} className="gap-1.5">
        <Check className="size-4" /> Guardar
      </Button>
      <Button type="button" variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Cancelar">
        <X className="size-4" />
      </Button>
    </div>
  );
}
