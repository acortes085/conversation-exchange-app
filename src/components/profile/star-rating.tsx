import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function StarRating({
  value,
  count,
  size = "sm",
}: {
  value: number;
  count?: number;
  size?: "sm" | "md";
}) {
  const px = size === "md" ? "size-5" : "size-4";
  const rounded = Math.round(value);
  return (
    <span
      className="inline-flex items-center gap-1.5"
      aria-label={count === 0 ? "Sin reseñas" : `${value.toFixed(1)} de 5 estrellas`}
    >
      <span className="inline-flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={cn(px, i <= rounded && count !== 0 ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")}
          />
        ))}
      </span>
      {count !== undefined && (
        <span className="text-xs text-muted-foreground tabular-nums">
          {count === 0 ? "Sin reseñas" : `${value.toFixed(1)} (${count})`}
        </span>
      )}
    </span>
  );
}
