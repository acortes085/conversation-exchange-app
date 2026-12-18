import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { MessageCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

type Mini = { id: string; full_name: string | null; avatar_url: string | null };
type Row = { id: string; user_a: string; last_message_at: string; a: Mini; b: Mini };

export default async function ChatListPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from("conversations")
    .select(
      "id, user_a, last_message_at, a:profiles!conversations_user_a_fkey(id, full_name, avatar_url), b:profiles!conversations_user_b_fkey(id, full_name, avatar_url)"
    )
    .order("last_message_at", { ascending: false });

  const rows = (data ?? []) as unknown as Row[];

  // Mensajes sin leer por conversación
  const { data: unreadRows } = await supabase
    .from("messages")
    .select("conversation_id")
    .is("read_at", null)
    .neq("sender_id", user?.id ?? "");
  const unreadBy = new Map<string, number>();
  (unreadRows ?? []).forEach((m) => unreadBy.set(m.conversation_id, (unreadBy.get(m.conversation_id) ?? 0) + 1));

  return (
    <main className="flex flex-col gap-4 px-4 py-8 sm:px-0">
      <h1 className="text-2xl font-bold tracking-tight">Mensajes</h1>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <MessageCircle className="size-8 text-muted-foreground" />
          <p className="font-medium">Todavía no tienes conversaciones</p>
          <Button nativeButton={false} render={<Link href="/search" />}>Buscar compañeros</Button>
        </div>
      ) : (
        <ul className="flex flex-col divide-y rounded-xl border bg-card">
          {rows.map((c) => {
            const other = c.user_a === user?.id ? c.b : c.a;
            const n = unreadBy.get(c.id) ?? 0;
            return (
              <li key={c.id}>
                <Link href={`/chat/${c.id}`} className="flex items-center gap-3 p-4 hover:bg-accent/50">
                  <Avatar className="size-11">
                    <AvatarImage src={other.avatar_url ?? undefined} alt="" />
                    <AvatarFallback>{(other.full_name ?? "?").charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className={n > 0 ? "truncate font-bold" : "truncate font-medium"}>{other.full_name ?? "Usuario"}</p>
                    <p className="text-xs text-muted-foreground">
                      Último mensaje {formatDistanceToNow(new Date(c.last_message_at), { addSuffix: true, locale: es })}
                    </p>
                  </div>
                  {n > 0 && (
                    <span
                      aria-label={`${n} sin leer`}
                      className="grid min-w-6 place-items-center rounded-full bg-red-600 px-1.5 text-xs font-bold leading-6 text-white tabular-nums"
                    >
                      {n}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
