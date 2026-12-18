import Link from "next/link";
import { Heart, Languages, LogOut, Search } from "lucide-react";
import { ChatLink } from "@/components/layout/chat-link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export async function Navbar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: { full_name: string | null; avatar_url: string | null } | null = null;
  let unread = 0;
  if (user) {
    const { count } = await supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .is("read_at", null)
      .neq("sender_id", user.id);
    unread = count ?? 0;
    const { data } = await supabase
      .from("profiles")
      .select("full_name, avatar_url")
      .eq("id", user.id)
      .single();
    profile = data;
  }

  const link =
    "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-brand-foreground/85 hover:bg-white/15 hover:text-brand-foreground";

  return (
    <header className="sticky top-0 z-40 bg-brand text-brand-foreground shadow-sm">
      <nav className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
        <Link href="/" className="mr-2 flex items-center gap-2 font-bold tracking-tight">
          <span className="grid size-8 place-items-center rounded-lg bg-white text-brand">
            <Languages className="size-4" />
          </span>
          <span className="hidden sm:inline">LinguaMeet</span>
        </Link>

        <Link href="/search" className={link}>
          <Search className="size-4" /> <span className="hidden sm:inline">Buscar</span>
        </Link>
        {user && (
          <Link href="/favorites" className={link}>
            <Heart className="size-4" /> <span className="hidden sm:inline">Favoritos</span>
          </Link>
        )}
        {user && <ChatLink userId={user.id} initialUnread={unread} className={link} />}

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <Link href="/settings/profile" aria-label="Editar mi perfil">
                <Avatar className="size-8">
                  <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
                  <AvatarFallback>{(profile?.full_name ?? "?").charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
              </Link>
              <form action="/auth/signout" method="post">
                <Button type="submit" variant="ghost" size="sm" className="gap-1.5 text-brand-foreground hover:bg-white/15 hover:text-brand-foreground">
                  <LogOut className="size-4" /> <span className="hidden sm:inline">Salir</span>
                </Button>
              </form>
            </>
          ) : (
            <Button nativeButton={false} render={<Link href="/login" />} size="sm" className="bg-cta text-cta-foreground hover:bg-cta/90">
              Entrar
            </Button>
          )}
        </div>
      </nav>
    </header>
  );
}
