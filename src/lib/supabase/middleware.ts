import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Rutas que exigen sesión. /search y /profile también la exigen porque las
 * políticas RLS de `profiles` solo permiten leer a usuarios autenticados.
 * Públicas: /, /login, /auth/*
 */
const PRIVATE_PREFIXES = ["/chat", "/settings", "/onboarding", "/search", "/profile", "/favorites"];

function isPrivate(pathname: string) {
  return PRIVATE_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

/** Redirige conservando las cookies de sesión que Supabase haya refrescado. */
function redirectKeepingCookies(from: NextResponse, url: URL) {
  const response = NextResponse.redirect(url);
  from.cookies.getAll().forEach((c) => response.cookies.set(c));
  return response;
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANTE: no pongas código entre createServerClient y getUser().
  // getUser() valida el token con Supabase (getSession() no es fiable en servidor).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Sin sesión en ruta privada -> /login?next=<ruta>
  if (!user && isPrivate(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", pathname + request.nextUrl.search);
    return redirectKeepingCookies(supabaseResponse, url);
  }

  // Con sesión, /login no tiene sentido
  if (user && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/search";
    url.search = "";
    return redirectKeepingCookies(supabaseResponse, url);
  }

  return supabaseResponse;
}
