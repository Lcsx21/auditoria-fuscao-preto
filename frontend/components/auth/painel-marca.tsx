import { ClipboardList, FileSpreadsheet, ListChecks } from "lucide-react";
import { Logo } from "@/components/logo";

function Titulo({ className = "" }: { className?: string }) {
  return (
    <h1 className={`font-display leading-[0.92] font-semibold tracking-tight uppercase ${className}`}>
      Auditoria
      <br />
      <span className="text-brand">de lojas</span>
      <br />e minuciosos
    </h1>
  );
}

const DESCRICAO =
  "Controle suas auditorias, registre produtos faltantes e gere relatórios profissionais em poucos cliques.";

/** O que o sistema faz de fato. */
const RECURSOS = [
  { icone: ClipboardList, texto: "Auditorias por loja, com número e status" },
  { icone: ListChecks, texto: "Minuciosos por setor, com total em tempo real" },
  { icone: FileSpreadsheet, texto: "Relatórios em PDF e Excel com capa" },
];

/** Grade fina de planilha que some em direção às bordas. */
function Grade() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-[0.07]"
      style={{
        backgroundImage:
          "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
        backgroundSize: "48px 48px",
        maskImage: "radial-gradient(ellipse 80% 70% at 70% 30%, #000 20%, transparent 75%)",
        WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 70% 30%, #000 20%, transparent 75%)",
      }}
    />
  );
}

/** Folha de conferência abstrata: linhas com marcações, sem dados. */
function Folha() {
  const linhas = [0.86, 0.62, 0.74, 0.5, 0.68, 0.42];
  return (
    <svg aria-hidden viewBox="0 0 240 264" className="anim-subir pointer-events-none absolute top-24 right-16 hidden w-[260px] xl:[@media(min-height:860px)]:block">
      <rect x="0.5" y="0.5" width="239" height="263" rx="10" fill="#fff" fillOpacity="0.02" stroke="#fff" strokeOpacity="0.12" />
      <rect x="20" y="22" width="56" height="6" rx="3" fill="#f5c400" />
      <rect x="20" y="36" width="104" height="4" rx="2" fill="#fff" fillOpacity="0.18" />
      <line x1="20" x2="220" y1="58" y2="58" stroke="#fff" strokeOpacity="0.12" />
      {linhas.map((l, i) => {
        const y = 78 + i * 28;
        const marcado = i < 4;
        return (
          <g key={i}>
            <rect
              x="20"
              y={y - 7}
              width="14"
              height="14"
              rx="3"
              fill={marcado ? "#f5c400" : "none"}
              fillOpacity={marcado ? 0.9 : 0}
              stroke={marcado ? "#f5c400" : "#fff"}
              strokeOpacity={marcado ? 1 : 0.25}
            />
            {marcado && <path d={`M24 ${y} l2.5 2.5 L31 ${y - 3}`} fill="none" stroke="#0a0a0a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />}
            <rect x="46" y={y - 2} width={150 * l} height="4" rx="2" fill="#fff" fillOpacity={marcado ? 0.28 : 0.14} />
          </g>
        );
      })}
      <line x1="20" x2="220" y1="238" y2="238" stroke="#fff" strokeOpacity="0.12" />
      <rect x="160" y="246" width="60" height="6" rx="3" fill="#fff" fillOpacity="0.35" />
    </svg>
  );
}

/** Painel escuro da marca (desktop) e faixa compacta (celular). */
export function PainelMarca() {
  return (
    <>
      {/* Desktop */}
      <section className="relative hidden flex-col overflow-hidden bg-ink text-white lg:flex">
        <Grade />
        <div aria-hidden className="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-brand/40 to-transparent" />
        <Folha />

        <div className="relative px-12 py-8 xl:px-16">
          <Logo />
        </div>
        <div className="relative flex flex-1 flex-col justify-end px-12 pb-12 xl:px-16">
          <div className="anim-subir mb-6 h-1 w-10 bg-brand" />
          <Titulo className="anim-subir text-[64px] xl:text-[78px]" />
          <p className="anim-subir mt-7 max-w-[27rem] text-[15px] leading-relaxed text-zinc-400">{DESCRICAO}</p>
          <ul className="mt-9 grid max-w-[30rem] gap-3 border-t border-white/10 pt-6">
            {RECURSOS.map(({ icone: Icone, texto }) => (
              <li key={texto} className="flex items-center gap-3 text-sm text-zinc-300">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-white/10 bg-white/[0.03] text-brand">
                  <Icone className="h-4 w-4" strokeWidth={1.75} />
                </span>
                {texto}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative border-t border-white/10 px-12 py-5 text-xs tracking-wide text-zinc-500 uppercase xl:px-16">
          Minha Auditoria | Sistema de auditoria
        </div>
      </section>

      {/* Celular / tablet: faixa compacta, o formulário vem logo abaixo */}
      <section className="relative overflow-hidden bg-ink px-6 pt-6 pb-7 text-white lg:hidden">
        <Grade />
        <div className="relative">
          <Logo />
          <Titulo className="mt-7 text-[32px] sm:text-5xl" />
        </div>
      </section>
    </>
  );
}
