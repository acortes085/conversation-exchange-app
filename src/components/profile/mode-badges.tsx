import { MapPin, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Mode } from "@/types";

export function ModeBadges({ modes }: { modes: Mode[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {modes.includes("face_to_face") && (
        <Badge className="gap-1 border-transparent bg-secondary text-primary hover:bg-secondary dark:bg-secondary dark:text-blue-200">
          <MapPin className="size-3" /> Presencial
        </Badge>
      )}
      {modes.includes("online") && (
        <Badge className="gap-1 border-transparent bg-emerald-100 text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300">
          <Video className="size-3" /> Online
        </Badge>
      )}
    </div>
  );
}
