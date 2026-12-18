import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ChatWindow } from "@/components/chat/chat-window";
import { createClient } from "@/lib/supabase/server";
import type { Message } from "@/types";

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) notFound();

  // RLS: si no eres participante, no devuelve nada
  const { data: conv } = await supabase
    .from("conversations")
    .select("id, user_a, user_b")
    .eq("id", conversationId)
    .single();
  if (!conv) notFound();

  const otherId = conv.user_a === user.id ? conv.user_b : conv.user_a;
  const [{ data: other }, { data: recent }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, avatar_url").eq("id", otherId).single(),
    supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const initial = ((recent ?? []) as Message[]).reverse();

  return (
    <div className="flex h-[calc(100dvh-4rem)] flex-col sm:rounded-xl sm:border sm:my-4 sm:h-[calc(100dvh-6rem)]">
      <header className="flex items-center gap-3 border-b p-3">
        <Link href="/chat" aria-label="Volver a mensajes" className="rounded-md p-1.5 hover:bg-accent">
          <ArrowLeft className="size-5" />
        </Link>
        <Link href={`/profile/${otherId}`} className="flex items-center gap-3">
          <Avatar className="size-9">
            <AvatarImage src={other?.avatar_url ?? undefined} alt="" />
            <AvatarFallback>{(other?.full_name ?? "?").charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <span className="font-semibold">{other?.full_name ?? "Usuario"}</span>
        </Link>
      </header>
      <ChatWindow conversationId={conversationId} userId={user.id} initialMessages={initial} />
    </div>
  );
}
