"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { Logo } from "@/components/logo";
import { Spinner } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

/** Recebe os links de confirmação de e-mail e de recuperação de senha. */
function Callback() {
  const router = useRouter();
  const params = useSearchParams();

  useEffect(() => {
    const nextParam = params.get("next") ?? "/";
    const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";
    const code = params.get("code");
    const sb = createClient();

    (async () => {
      // O cliente troca o código pela sessão automaticamente ao iniciar.
      let { data } = await sb.auth.getSession();
      if (!data.session && code) {
        await sb.auth.exchangeCodeForSession(code);
        ({ data } = await sb.auth.getSession());
      }
      router.replace(data.session ? next : "/login");
    })();
  }, [params, router]);

  return null;
}

export default function CallbackPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-ink">
      <div className="flex flex-col items-center gap-6">
        <Logo />
        <Spinner className="h-6 w-6 text-brand" />
      </div>
      <Suspense>
        <Callback />
      </Suspense>
    </main>
  );
}
