import { MODES, countryName, languageName } from "@/lib/constants";

/** Parámetros de /search que forman parte de una búsqueda guardada (sin paginación). */
export function searchQueryFrom(params: URLSearchParams) {
  const sp = new URLSearchParams();
  [...params.entries()]
    .filter(([k, v]) => k !== "page" && v)
    .sort(([a], [b]) => a.localeCompare(b)) // orden estable => detecta duplicados
    .forEach(([k, v]) => sp.set(k, v));
  return sp.toString();
}

/** Resumen legible de una búsqueda guardada. */
export function describeSearch(query: string) {
  const sp = new URLSearchParams(query);
  const parts: string[] = [];
  if (sp.get("native")) parts.push(`Habla ${languageName(sp.get("native")!)}`);
  if (sp.get("learning")) parts.push(`Aprende ${languageName(sp.get("learning")!)}`);
  if (sp.get("city")) parts.push(sp.get("city")!);
  if (sp.get("country")) parts.push(countryName(sp.get("country")!) ?? sp.get("country")!);
  const mode = MODES.find((m) => m.value === sp.get("mode"));
  if (mode) parts.push(mode.label);
  if (sp.get("q")) parts.push(`“${sp.get("q")}”`);
  return parts.join(" · ") || "Búsqueda personalizada";
}
