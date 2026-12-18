"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Existing = { id: string; rating: number; comment: string | null } | null;

export function ReviewDialog({
  reviewerId, revieweeId, revieweeName, existing,
}: {
  reviewerId: string; revieweeId: string; revieweeName: string; existing: Existing;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [saving, setSaving] = useState(false);

  async function save() {
    if (rating < 1) {
      toast.error("Elige de 1 a 5 estrellas.");
      return;
    }
    setSaving(true);
    const supabase = createClient();
    const body = { rating, comment: comment.trim() || null };
    const { error } = existing
      ? await supabase.from("reviews").update(body).eq("id", existing.id)
      : await supabase.from("reviews").insert({ ...body, reviewer_id: reviewerId, reviewee_id: revieweeId });
    setSaving(false);

    if (error) {
      toast.error(
        error.code === "23505"
          ? "Ya dejaste una reseña a este usuario."
          : "No se pudo guardar la reseña. Debes haber conversado antes con esta persona."
      );
      return;
    }
    toast.success(existing ? "Reseña actualizada" : "Reseña publicada");
    setOpen(false);
    router.refresh();
  }

  const shown = hover || rating;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" className="gap-2" />}>
        <Star className="size-4" /> {existing ? "Editar mi reseña" : "Dejar una reseña"}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reseña para {revieweeName}</DialogTitle>
          <DialogDescription>Cuenta cómo fue practicar con esta persona.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div role="radiogroup" aria-label="Puntuación" className="flex gap-1" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={rating === i}
                aria-label={`${i} ${i === 1 ? "estrella" : "estrellas"}`}
                onMouseEnter={() => setHover(i)}
                onClick={() => setRating(i)}
                className="rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Star className={cn("size-8", i <= shown ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")} />
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="review-comment">Comentario (opcional)</Label>
            <Textarea
              id="review-comment"
              value={comment}
              maxLength={1000}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Fue puntual, paciente y muy simpático…"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button onClick={save} disabled={saving} className="gap-2">
            {saving && <Loader2 className="size-4 animate-spin" />} Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
