"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function DeleteSavedSearch({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    const { error } = await createClient().from("saved_searches").delete().eq("id", id);
    if (error) {
      console.error("búsquedas guardadas:", error);
      toast.error(`No se pudo eliminar la búsqueda (${error.code ?? "error"}: ${error.message})`);
      setBusy(false);
      return;
    }
    toast.success("Búsqueda eliminada");
    router.refresh();
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={remove}
      disabled={busy}
      aria-label={`Eliminar búsqueda ${name}`}
    >
      <Trash2 className="size-4" />
    </Button>
  );
}
