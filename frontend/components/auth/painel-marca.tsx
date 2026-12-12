import { Logo } from "@/components/logo";

/** Textura do painel: grade fina + listras diagonais, apagando nas bordas. */
function Textura() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(ellipse 80% 70% at 70% 30%, #000 30%, transparent 75%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{ backgroundImage: "repeating-linear-gradient(135deg, #f5c400 0 1px, transparent 1px 18px)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 -right-40 h-[28rem] w-[28rem] rounded-full bg-brand/10 blur-3xl"
      />
    </>
  );
}

/**
 * Composição gráfica: fichas de contagem empilhadas (estoque), linhas conferidas
 * e uma linha destacada em amarelo (o item faltante), com código de barras.
 * Puramente ilustrativa: não mostra números nem dados.
 */
function FichaAuditoria() {
  const linhas = [0, 1, 2, 3, 4];
  const larguras = [150, 118, 136, 96, 128];
  return (
    <svg viewBox="0 0 400 230" className="h-auto w-full max-w-[400px]" aria-hidden>
      {/* fichas ao fundo */}
      <rect x="74" y="8" width="296" height="196" rx="14" fill="#fff" fillOpacity="0.02" stroke="#fff" strokeOpacity="0.08" transform="rotate(4 222 106)" />
      <rect x="66" y="12" width="296" height="196" rx="14" fill="#fff" fillOpacity="0.03" stroke="#fff" strokeOpacity="0.1" transform="rotate(2 214 110)" />
      {/* ficha principal */}
      <rect x="56" y="18" width="296" height="196" rx="14" fill="#161618" stroke="#fff" strokeOpacity="0.16" />
      <rect x="56" y="18" width="296" height="40" rx="14" fill="#fff" fillOpacity="0.04" />
      <rect x="76" y="34" width="84" height="8" rx="4" fill="#f5c400" />
      <rect x="290" y="34" width="42" height="8" rx="4" fill="#fff" fillOpacity="0.18" />
      {linhas.map((i) => {
        const y = 74 + i * 26;
        const falta = i === 2;
        return (
          <g key={i}>
            {falta && <rect x="64" y={y - 7} width="280" height="24" rx="7" fill="#f5c400" fillOpacity="0.14" />}
            <rect
              x="76"
              y={y}
              width="11"
              height="11"
              rx="3"
              fill={falta ? "#f5c400" : "none"}
              stroke={falta ? "#f5c400" : "#fff"}
              strokeOpacity={falta ? 1 : 0.35}
            />
            {falta ? (
              <path d={`M79 ${y + 5.5} h5`} stroke="#0b0b0c" strokeWidth="2" strokeLinecap="round" />
            ) : (
              <path d={`M78.5 ${y + 5.5} l2.2 2.2 l4 -4.4`} stroke="#fff" strokeOpacity="0.7" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            )}
            <rect x="98" y={y + 2} width={larguras[i]} height="7" rx="3.5" fill={falta ? "#f5c400" : "#fff"} fillOpacity={falta ? 0.85 : 0.16} />
            <rect x="300" y={y + 2} width="32" height="7" rx="3.5" fill={falta ? "#f5c400" : "#fff"} fillOpacity={falta ? 0.85 : 0.12} />
          </g>
        );
      })}
      {/* código de barras */}
      <g transform="translate(8 150)" fill="#fff" fillOpacity="0.55">
        {[0, 4, 6, 11, 14, 16, 21, 23, 27, 32, 34, 38].map((x, i) => (
          <rect key={x} x={x} y="0" width={i % 3 === 0 ? 2.5 : 1.5} height="56" />
        ))}
      </g>
    </svg>
  );
}

function Titulo({ className = "" }: { className?: string }) {
  return (
    <h1 className={`font-display leading-[0.92] font-extrabold tracking-tight uppercase ${className}`}>
      Auditoria
      <br />
      <span className="text-brand">de lojas</span>
      <br />e minuciosos
    </h1>
  );
}

const DESCRICAO =
  "Controle suas auditorias, registre produtos faltantes e gere relatórios profissionais em poucos cliques.";

/** Painel escuro da marca (desktop) e cabeçalho compacto (celular). */
export function PainelMarca() {
  return (
    <>
      {/* Desktop */}
      <section className="relative hidden overflow-hidden bg-ink text-white lg:flex lg:flex-col">
        <Textura />
        <div className="relative flex flex-1 flex-col justify-between p-12 xl:p-16">
          <Logo />
          <div className="my-8 [@media(max-height:780px)]:hidden">
            <FichaAuditoria />
          </div>
          <div>
            <div className="mb-6 h-1.5 w-16 rounded-full bg-brand" />
            <Titulo className="text-6xl xl:text-7xl" />
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-zinc-400">{DESCRICAO}</p>
          </div>
          <div className="mt-10 flex items-center gap-3 text-[11px] font-semibold tracking-[0.22em] text-zinc-500 uppercase">
            <span className="h-px w-8 bg-zinc-700" />
            Minha Auditoria <span className="text-brand">|</span> Sistema de auditoria
          </div>
        </div>
      </section>

      {/* Celular / tablet */}
      <section className="relative overflow-hidden bg-ink px-6 pt-6 pb-8 text-white lg:hidden">
        <Textura />
        <div className="relative">
          <Logo />
          <Titulo className="mt-5 text-[2.25rem] sm:text-5xl" />
          <p className="mt-3 hidden max-w-md text-sm leading-relaxed text-zinc-400 sm:block">{DESCRICAO}</p>
        </div>
      </section>
    </>
  );
}
