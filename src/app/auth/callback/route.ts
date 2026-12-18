import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Solo rutas internas ("/algo"): evita open redirects con ?next=//evil.com */
function safeNext(next: string | null) {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return "/search";
  }
  return next;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(`${origin}/login?error=auth_failed`);
  }

  // Marca actividad y comprueba si el perfil ya está completo
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let destination = next;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .update({ last_seen_at: new Date().toISOString() })
      .eq("id", user.id)
      .select("onboarded")
      .single();

    // Primer inicio de sesión: completar idiomas y modalidades
    if (!profile?.onboarded) destination = "/onboarding";
  }

  // Detrás de un proxy/Vercel el host real llega en x-forwarded-host
  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocal = process.env.NODE_ENV === "development";
  const base = !isLocal && forwardedHost ? `https://${forwardedHost}` : origin;

  return NextResponse.redirect(`${base}${destination}`);
}
