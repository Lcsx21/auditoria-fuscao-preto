"use client";

import { LogOut } from "lucide-react";
import { BASE_PATH } from "@/lib/base-path";
import { createClient } from "@/lib/supabase/client";

export function BotaoSair({ className = "" }: { className?: string }) {
  return (
    <button
      className={className}
      onClick={async () => {
        await createClient().auth.signOut();
        window.location.href = `${BASE_PATH}/login/`;
      }}
    >
      <LogOut className="h-4 w-4" /> Sair
    </button>
  );
}
