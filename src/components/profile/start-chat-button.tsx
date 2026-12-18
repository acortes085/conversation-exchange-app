"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function StartChatButton({ otherId }: { otherId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function start() {
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase.rpc("get_or_create_conversation", { p_other: otherId });
    if (error || !data) {
      toast.error("No se pudo abrir la conversación.");
      setLoading(false);
      return;
    }
    router.push(`/chat/${data}`);
  }

  return (
    <Button onClick={start} disabled={loading} className="gap-2">
      {loading ? <Loader2 className="size-4 animate-spin" /> : <MessageCircle className="size-4" />}
      Enviar mensaje
    </Button>
  );
}
