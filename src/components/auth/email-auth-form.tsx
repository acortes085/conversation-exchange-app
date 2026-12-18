"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Tab = "signin" | "signup";

/** Solo rutas internas, como en el callback. */
function safeNext(next?: string) {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/search";
}

export function EmailAuthForm({ next }: { next?: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function afterLogin(supabase: ReturnType<typeof createClient>) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    let dest = safeNext(next);
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", user.id)
        .select("onboarded")
        .single();
      if (!profile?.onboarded) dest = "/onboarding";
    }
    router.push(dest);
    router.refresh();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return toast.error("La contraseña debe tener al menos 8 caracteres.");
    if (tab === "signup" && !name.trim()) return toast.error("Escribe tu nombre.");

    setLoading(true);
    const supabase = createClient();

    if (tab === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        setLoading(false);
        return toast.error(
          error.code === "email_not_confirmed"
            ? "Confirma tu correo antes de entrar. Revisa tu bandeja de entrada."
            : "Correo o contraseña incorrectos."
        );
      }
      await afterLogin(supabase);
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: name.trim() }, // el trigger lo copia a profiles.full_name
        emailRedirectTo: `${location.origin}/auth/callback`,
      },
    });
    if (error) {
      setLoading(false);
      return toast.error(
        error.code === "user_already_exists" || /already/i.test(error.message)
          ? "Ya existe una cuenta con ese correo."
          : error.message
      );
    }
    if (data.session) {
      await afterLogin(supabase); // confirmación de correo desactivada
    } else {
      setLoading(false);
      setSentTo(email.trim()); // hay que confirmar el correo
    }
  }

  if (sentTo) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border bg-card p-6 text-center">
        <MailCheck className="size-8 text-emerald-600" />
        <p className="font-semibold">Revisa tu correo</p>
        <p className="text-sm text-muted-foreground">
          Enviamos un enlace de confirmación a <b>{sentTo}</b>. Ábrelo para activar tu cuenta.
        </p>
        <Button variant="ghost" size="sm" onClick={() => setSentTo(null)}>Volver</Button>
      </div>
    );
  }

  const tabClass = (active: boolean) =>
    cn(
      "flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition",
      active ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"
    );

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Modo de acceso">
        <button type="button" className={tabClass(tab === "signin")} aria-pressed={tab === "signin"} onClick={() => setTab("signin")}>
          Entrar
        </button>
        <button type="button" className={tabClass(tab === "signup")} aria-pressed={tab === "signup"} onClick={() => setTab("signup")}>
          Crear cuenta
        </button>
      </div>

      {tab === "signup" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="auth-name">Nombre</Label>
          <Input id="auth-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="auth-email">Correo electrónico</Label>
        <Input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="auth-password">Contraseña</Label>
        <Input
          id="auth-password"
          type="password"
          autoComplete={tab === "signin" ? "current-password" : "new-password"}
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {tab === "signup" && <p className="text-xs text-muted-foreground">Mínimo 8 caracteres.</p>}
      </div>

      <Button type="submit" size="lg" disabled={loading} className="gap-2">
        {loading && <Loader2 className="size-4 animate-spin" />}
        {tab === "signin" ? "Entrar" : "Crear cuenta"}
      </Button>
    </form>
  );
}
