import { Languages } from "lucide-react";
import { EmailAuthForm } from "@/components/auth/email-auth-form";
import { GoogleButton } from "@/components/auth/google-button";

type SP = Promise<{ next?: string; error?: string }>;

// Pon NEXT_PUBLIC_ENABLE_GOOGLE=true en .env.local cuando Google OAuth esté configurado.
const GOOGLE_ENABLED = process.env.NEXT_PUBLIC_ENABLE_GOOGLE === "true";

export default async function LoginPage({ searchParams }: { searchParams: SP }) {
  const { next, error } = await searchParams;

  return (
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center gap-6 px-4 py-12">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <Languages className="size-6" />
        </span>
        <h1 className="text-2xl font-bold tracking-tight">Entra en LinguaMeet</h1>
        <p className="text-sm text-muted-foreground">
          Encuentra hablantes nativos, practica tu idioma y haz amigos de todo el mundo.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          No pudimos completar el inicio de sesión. Inténtalo de nuevo.
        </p>
      )}

      {GOOGLE_ENABLED && (
        <>
          <GoogleButton next={next} />
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> o con tu correo <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}

      <EmailAuthForm next={next} />
    </main>
  );
}
