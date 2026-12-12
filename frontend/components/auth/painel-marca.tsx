import { Logo } from "@/components/logo";

function Titulo({ className = "" }: { className?: string }) {
  return (
    <h1 className={`font-display leading-[0.95] font-semibold tracking-tight uppercase ${className}`}>
      Auditoria
      <br />
      <span className="text-brand">de lojas</span>
      <br />e minuciosos
    </h1>
  );
}

const DESCRICAO =
  "Controle suas auditorias, registre produtos faltantes e gere relatórios profissionais em poucos cliques.";

/** Painel escuro da marca (desktop) e faixa compacta (celular). Estrutura por linhas finas, sem ornamentos. */
export function PainelMarca() {
  return (
    <>
      {/* Desktop */}
      <section className="hidden flex-col bg-ink text-white lg:flex">
        <div className="border-b border-white/10 px-12 py-8 xl:px-16">
          <Logo />
        </div>
        <div className="flex flex-1 flex-col justify-end px-12 pb-14 xl:px-16">
          <Titulo className="text-[64px] xl:text-[76px]" />
          <p className="mt-7 max-w-[26rem] text-[15px] leading-relaxed text-zinc-400">{DESCRICAO}</p>
        </div>
        <div className="border-t border-white/10 px-12 py-5 text-xs text-zinc-500 xl:px-16">Minha Auditoria | Sistema de auditoria</div>
      </section>

      {/* Celular / tablet */}
      <section className="bg-ink px-6 pt-6 pb-7 text-white lg:hidden">
        <Logo />
        <Titulo className="mt-8 text-[34px] sm:text-5xl" />
      </section>
    </>
  );
}
