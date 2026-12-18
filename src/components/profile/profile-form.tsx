"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, Loader2, Plus, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  CHAT_APPS, COUNTRY_CODES, GENDERS, LANGUAGE_CODES, LEVELS, MODES,
  countryName, languageName, timezones,
} from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { Level, Mode, Profile, ProfileLanguage } from "@/types";

type Learning = { code: string; level: Level };

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent"
      )}
    >
      {children}
    </button>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

export function ProfileForm({
  profile, languages, mode,
}: {
  profile: Profile; languages: ProfileLanguage[]; mode: "onboarding" | "settings";
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const fileRef = useRef<HTMLInputElement>(null);

  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url);
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [country, setCountry] = useState(profile.country ?? "");
  const [state, setState] = useState(profile.state ?? "");
  const [city, setCity] = useState(profile.city ?? "");
  const [timezone, setTimezone] = useState(
    profile.timezone ?? (typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "")
  );
  const [gender, setGender] = useState(profile.gender ?? "");
  // En el formulario se pide la edad; en la base de datos se guarda el año de nacimiento
  // (así la edad que se muestra se mantiene al día sin que el usuario la actualice).
  const [age, setAge] = useState(profile.birth_year ? String(new Date().getFullYear() - profile.birth_year) : "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [interests, setInterests] = useState(profile.interests.join(", "));
  const [modes, setModes] = useState<Mode[]>(profile.modes);
  const [chatApps, setChatApps] = useState<string[]>(profile.chat_apps);
  const [native, setNative] = useState<string[]>(
    languages.filter((l) => l.kind === "native").map((l) => l.language_code)
  );
  const [learning, setLearning] = useState<Learning[]>(
    languages.filter((l) => l.kind === "learning").map((l) => ({ code: l.language_code, level: (l.level ?? "A1") as Level }))
  );
  const [newLearning, setNewLearning] = useState<Learning>({ code: "", level: "A1" });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const langOptions = useMemo(
    () => LANGUAGE_CODES.map((c) => ({ value: c, label: languageName(c) })).sort((a, b) => a.label.localeCompare(b.label, "es")),
    []
  );
  const countries = useMemo(
    () => COUNTRY_CODES.map((c) => ({ value: c, label: countryName(c) })).sort((a, b) => a.label.localeCompare(b.label, "es")),
    []
  );
  const zones = useMemo(() => timezones().map((z) => ({ value: z, label: z.replace(/_/g, " ") })), []);
  const genderItems = [{ value: "none", label: "Prefiero no decirlo" }, ...GENDERS.map((g) => ({ ...g }))];

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  async function uploadAvatar(file: File) {
    if (file.size > 2 * 1024 * 1024) return toast.error("La imagen no puede superar 2 MB.");
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
      return toast.error("Usa una imagen PNG, JPG o WebP.");
    setUploading(true);
    const ext = file.type.split("/")[1].replace("jpeg", "jpg");
    const path = `${profile.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
    if (error) {
      setUploading(false);
      return toast.error("No se pudo subir la imagen.");
    }
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    setAvatarUrl(data.publicUrl);
    await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", profile.id);
    setUploading(false);
  }

  function addLearning() {
    if (!newLearning.code) return toast.error("Elige un idioma.");
    if (learning.some((l) => l.code === newLearning.code)) return toast.error("Ese idioma ya está en la lista.");
    setLearning([...learning, newLearning]);
    setNewLearning({ code: "", level: "A1" });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const ageNum = age.trim() ? Number(age) : null;
    const year = ageNum !== null ? new Date().getFullYear() - ageNum : null;

    if (!fullName.trim()) return toast.error("Escribe tu nombre.");
    if (native.length === 0) return toast.error("Añade al menos un idioma nativo.");
    if (learning.length === 0) return toast.error("Añade al menos un idioma que quieras aprender.");
    if (modes.length === 0) return toast.error("Elige al menos una modalidad.");
    if (!country) return toast.error("Elige tu país.");
    if (modes.includes("face_to_face") && !city.trim()) return toast.error("Indica tu ciudad para quedar en persona.");
    if (ageNum !== null && (!Number.isInteger(ageNum) || ageNum < 13 || ageNum > 110))
      return toast.error("Indica una edad entre 13 y 110 años.");

    setSaving(true);
    const { error: pErr } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim(),
        country,
        state: state.trim() || null,
        city: city.trim() || null,
        timezone: timezone || null,
        gender: gender || null,
        birth_year: year,
        bio: bio.trim() || null,
        interests: interests.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 20),
        modes,
        chat_apps: modes.includes("online") ? chatApps : [],
        onboarded: true,
      })
      .eq("id", profile.id);

    // Reemplazo de idiomas (no es transaccional; si falla, se puede reintentar)
    let lErr = null;
    if (!pErr) {
      const del = await supabase.from("profile_languages").delete().eq("profile_id", profile.id);
      const ins = await supabase.from("profile_languages").insert([
        ...native.map((code) => ({ profile_id: profile.id, language_code: code, kind: "native", level: null })),
        ...learning.map((l) => ({ profile_id: profile.id, language_code: l.code, kind: "learning", level: l.level })),
      ]);
      lErr = del.error ?? ins.error;
    }
    setSaving(false);

    if (pErr || lErr) return toast.error("No se pudo guardar el perfil. Inténtalo de nuevo.");
    toast.success("Perfil guardado");
    if (mode === "onboarding") router.push("/search");
    else router.refresh();
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-8">
      {/* Avatar */}
      <div className="flex items-center gap-4">
        <Avatar className="size-20">
          <AvatarImage src={avatarUrl ?? undefined} alt="" />
          <AvatarFallback className="text-2xl">{(fullName || "?").charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <input
            ref={fileRef}
            id="avatar-file"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])}
          />
          <Button type="button" variant="outline" size="sm" className="gap-2" disabled={uploading} onClick={() => fileRef.current?.click()}>
            {uploading ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />} Cambiar foto
          </Button>
          <p className="mt-1 text-xs text-muted-foreground">PNG, JPG o WebP · máx. 2 MB</p>
        </div>
      </div>

      {/* Datos básicos */}
      <section className="grid gap-4 sm:grid-cols-2">
        <Field id="p-name" label="Nombre">
          <Input id="p-name" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={80} />
        </Field>
        <Field id="p-age" label="Edad (opcional)">
          <Input id="p-age" type="number" inputMode="numeric" min={13} max={110} value={age} onChange={(e) => setAge(e.target.value)} placeholder="30" />
        </Field>
        <Field id="p-country" label="País">
          <Select value={country || null} items={countries} onValueChange={(v) => setCountry(v ?? "")}>
            <SelectTrigger id="p-country" className="w-full"><SelectValue placeholder="Elige tu país" /></SelectTrigger>
            <SelectContent className="max-h-72">
              {countries.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field id="p-state" label="Provincia / estado (opcional)">
          <Input id="p-state" value={state} onChange={(e) => setState(e.target.value)} />
        </Field>
        <Field id="p-city" label="Ciudad">
          <Input id="p-city" value={city} onChange={(e) => setCity(e.target.value)} />
        </Field>
        <Field id="p-tz" label="Zona horaria">
          <Select value={timezone || null} items={zones} onValueChange={(v) => setTimezone(v ?? "")}>
            <SelectTrigger id="p-tz" className="w-full"><SelectValue placeholder="Elige tu zona" /></SelectTrigger>
            <SelectContent className="max-h-72">
              {zones.map((z) => <SelectItem key={z.value} value={z.value}>{z.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field id="p-gender" label="Género (opcional)">
          <Select value={gender || "none"} items={genderItems} onValueChange={(v) => setGender(!v || v === "none" ? "" : v)}>
            <SelectTrigger id="p-gender" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Prefiero no decirlo</SelectItem>
              {GENDERS.map((g) => <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
      </section>

      {/* Idiomas */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="p-native">Idiomas nativos</Label>
          <div className="flex flex-wrap gap-1.5">
            {native.map((c) => (
              <Badge key={c} variant="secondary" className="gap-1 pr-1">
                {languageName(c)}
                <button type="button" aria-label={`Quitar ${languageName(c)}`} onClick={() => setNative(native.filter((x) => x !== c))}>
                  <X className="size-3.5" />
                </button>
              </Badge>
            ))}
          </div>
          <Select value={null} items={langOptions} onValueChange={(v) => v && !native.includes(v) && setNative([...native, v])}>
            <SelectTrigger id="p-native" className="w-full sm:w-72"><SelectValue placeholder="Añadir idioma nativo" /></SelectTrigger>
            <SelectContent className="max-h-72">
              {langOptions.map((l) => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="p-learn">Idiomas que quiero aprender</Label>
          <div className="flex flex-wrap gap-1.5">
            {learning.map((l) => (
              <Badge key={l.code} variant="outline" className="gap-1 pr-1">
                {languageName(l.code)} · {l.level}
                <button type="button" aria-label={`Quitar ${languageName(l.code)}`} onClick={() => setLearning(learning.filter((x) => x.code !== l.code))}>
                  <X className="size-3.5" />
                </button>
              </Badge>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={newLearning.code || null} items={langOptions} onValueChange={(v) => setNewLearning({ ...newLearning, code: v ?? "" })}>
              <SelectTrigger id="p-learn" className="w-full sm:w-56"><SelectValue placeholder="Idioma" /></SelectTrigger>
              <SelectContent className="max-h-72">
                {langOptions.map((l) => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={newLearning.level} items={LEVELS.map((l) => ({ ...l }))} onValueChange={(v) => v && setNewLearning({ ...newLearning, level: v as Level })}>
              <SelectTrigger aria-label="Nivel" className="w-full sm:w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                {LEVELS.map((l) => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button type="button" variant="secondary" onClick={addLearning} className="gap-1.5">
              <Plus className="size-4" /> Añadir
            </Button>
          </div>
        </div>
      </section>

      {/* Modalidades */}
      <section className="flex flex-col gap-3">
        <Label>Cómo quiero practicar</Label>
        <div className="flex flex-wrap gap-2">
          {MODES.map((m) => (
            <Chip key={m.value} active={modes.includes(m.value)} onClick={() => setModes(toggle(modes, m.value))}>
              {m.label}
            </Chip>
          ))}
        </div>
        {modes.includes("online") && (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">Plataformas que uso (además del chat integrado)</p>
            <div className="flex flex-wrap gap-2">
              {CHAT_APPS.map((a) => (
                <Chip key={a.value} active={chatApps.includes(a.value)} onClick={() => setChatApps(toggle(chatApps, a.value))}>
                  {a.label}
                </Chip>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Sobre mí */}
      <section className="grid gap-4">
        <Field id="p-bio" label="Sobre mí">
          <Textarea id="p-bio" rows={4} maxLength={1000} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Cuéntanos quién eres y qué buscas." />
        </Field>
        <Field id="p-interests" label="Intereses (separados por comas)">
          <Input id="p-interests" value={interests} onChange={(e) => setInterests(e.target.value)} placeholder="viajes, cine, senderismo" />
        </Field>
      </section>

      <Button type="submit" size="lg" disabled={saving} className="gap-2 sm:self-start">
        {saving && <Loader2 className="size-4 animate-spin" />}
        {mode === "onboarding" ? "Guardar y empezar" : "Guardar cambios"}
      </Button>
    </form>
  );
}
