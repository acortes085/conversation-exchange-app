"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SaveSearchButton } from "@/components/favorites/save-search-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  CHAT_APPS, COUNTRY_CODES, GENDERS, LANGUAGE_CODES, LEVELS, MODES,
  countryName, languageName, timezones,
} from "@/lib/constants";

const FIELDS = [
  "native", "learning", "level_min", "level_max", "country", "state", "city", "timezone",
  "mode", "chat_app", "gender", "age_min", "age_max", "q", "sort",
] as const;
type Field = (typeof FIELDS)[number];
type Values = Record<Field, string>;

function FilterSelect({
  id, label, value, onChange, options, all = "Todos",
}: {
  id: string; label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[]; all?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={value || "all"}
        items={[{ value: "all", label: all }, ...options]}
        onValueChange={(v) => onChange(!v || v === "all" ? "" : v)}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          <SelectItem value="all">{all}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function TextField({
  id, label, value, onChange, type = "text", placeholder,
}: {
  id: string; label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function SearchFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const empty = Object.fromEntries(FIELDS.map((f) => [f, ""])) as Values;
  const [v, setV] = useState<Values>(() =>
    Object.fromEntries(FIELDS.map((f) => [f, params.get(f) ?? ""])) as Values
  );
  const set = (k: Field) => (val: string) => setV((p) => ({ ...p, [k]: val }));

  const languages = useMemo(
    () => LANGUAGE_CODES.map((c) => ({ value: c, label: languageName(c) })).sort((a, b) => a.label.localeCompare(b.label, "es")),
    []
  );
  const countries = useMemo(
    () => COUNTRY_CODES.map((c) => ({ value: c, label: countryName(c) })).sort((a, b) => a.label.localeCompare(b.label, "es")),
    []
  );
  const zones = useMemo(() => timezones().map((z) => ({ value: z, label: z.replace(/_/g, " ") })), []);

  function apply(e?: React.FormEvent) {
    e?.preventDefault();
    const sp = new URLSearchParams();
    FIELDS.forEach((f) => v[f] && sp.set(f, v[f]));
    router.push(`/search?${sp.toString()}`);
  }

  function clear() {
    setV(empty);
    router.push("/search");
  }

  return (
    <form onSubmit={apply} className="flex flex-col gap-4 rounded-xl border bg-card p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <FilterSelect id="f-native" label="Habla (nativo)" value={v.native} onChange={set("native")} options={languages} />
        <FilterSelect id="f-learning" label="Aprende" value={v.learning} onChange={set("learning")} options={languages} />
        <FilterSelect id="f-country" label="País" value={v.country} onChange={set("country")} options={countries} />
        <TextField id="f-city" label="Ciudad" value={v.city} onChange={set("city")} />
        <FilterSelect id="f-mode" label="Modalidad" value={v.mode} onChange={set("mode")} options={MODES.map((m) => ({ ...m }))} />
        <FilterSelect
          id="f-sort" label="Ordenar por" value={v.sort || "recent"} all="Más recientes"
          onChange={(x) => set("sort")(x === "recent" ? "" : x)}
          options={[
            { value: "rating", label: "Mejor puntuación" },
            { value: "last_seen", label: "Último acceso" },
          ]}
        />
        <div className="sm:col-span-2">
          <TextField id="f-q" label="Palabra clave" value={v.q} onChange={set("q")} placeholder="Intereses o biografía" />
        </div>
      </div>

      <details className="group">
        <summary className="cursor-pointer text-sm font-medium text-primary">Más filtros</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FilterSelect id="f-lmin" label="Nivel desde" value={v.level_min} onChange={set("level_min")} options={LEVELS.map((l) => ({ ...l }))} all="Cualquiera" />
          <FilterSelect id="f-lmax" label="Nivel hasta" value={v.level_max} onChange={set("level_max")} options={LEVELS.map((l) => ({ ...l }))} all="Cualquiera" />
          <TextField id="f-state" label="Provincia / estado" value={v.state} onChange={set("state")} />
          <FilterSelect id="f-tz" label="Zona horaria" value={v.timezone} onChange={set("timezone")} options={zones} />
          <FilterSelect id="f-app" label="App de chat" value={v.chat_app} onChange={set("chat_app")} options={CHAT_APPS.map((a) => ({ ...a }))} />
          <FilterSelect id="f-gender" label="Género" value={v.gender} onChange={set("gender")} options={GENDERS.map((g) => ({ ...g }))} />
          <TextField id="f-amin" label="Edad desde" type="number" value={v.age_min} onChange={set("age_min")} />
          <TextField id="f-amax" label="Edad hasta" type="number" value={v.age_max} onChange={set("age_max")} />
        </div>
      </details>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="gap-1.5"><Search className="size-4" /> Buscar</Button>
        <Button type="button" variant="ghost" onClick={clear} className="gap-1.5"><X className="size-4" /> Limpiar</Button>
        <SaveSearchButton values={v} />
      </div>
    </form>
  );
}
