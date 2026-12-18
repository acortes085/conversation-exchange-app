"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Message } from "@/types";

/**
 * Enlace "Chat" del menú con contador de no leídos y avisos en directo.
 * Escucha los INSERT de `messages`: Realtime aplica RLS, así que solo llegan
 * mensajes de tus propias conversaciones.
 */
export function ChatLink({
  userId,
  initialUnread,
  className,
}: {
  userId: string;
  initialUnread: number;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const [supabase] = useState(() => createClient());
  const [unread, setUnread] = useState(initialUnread);

  const countUnread = useCallback(
    async () =>
      (
        await supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .is("read_at", null)
          .neq("sender_id", userId)
      ).count ?? 0,
    [supabase, userId]
  );
  const refresh = useCallback(() => {
    countUnread().then(setUnread);
  }, [countUnread]);

  // Recalcula al navegar (p. ej. al salir de una conversación ya leída)
  useEffect(() => {
    pathRef.current = pathname;
    let active = true;
    countUnread().then((n) => active && setUnread(n));
    return () => {
      active = false;
    };
  }, [pathname, countUnread]);

  useEffect(() => {
    const channel = supabase
      .channel(`notify:${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, async (payload) => {
        const m = payload.new as Message;
        if (m.sender_id === userId) return;
        // Si ya estás dentro de esa conversación, el chat lo marca como leído
        if (pathRef.current === `/chat/${m.conversation_id}`) return;

        refresh();
        if (pathRef.current === "/chat") router.refresh(); // actualiza la lista

        const { data } = await supabase.from("profiles").select("full_name").eq("id", m.sender_id).single();
        toast(`Nuevo mensaje de ${data?.full_name ?? "un compañero"}`, {
          description: m.content.length > 100 ? m.content.slice(0, 100) + "…" : m.content,
          action: { label: "Ver", onClick: () => router.push(`/chat/${m.conversation_id}`) },
        });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, () => refresh())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, userId, router, refresh]);

  // Contador también en el título de la pestaña: "(2) LinguaMeet"
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\)\s/, "");
    document.title = unread > 0 ? `(${unread}) ${base}` : base;
  }, [unread, pathname]);

  return (
    <Link
      href="/chat"
      className={`relative ${className ?? ""}`}
      aria-label={unread > 0 ? `Chat, ${unread} mensajes sin leer` : "Chat"}
    >
      <MessageCircle className="size-4" /> <span className="hidden sm:inline">Chat</span>
      {unread > 0 && (
        <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[11px] font-bold leading-5 text-white tabular-nums">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
