/**
 * Símbolo "Lista conferida": quadrado preto com uma lista em que o primeiro item está marcado.
 * Abaixo de 28px usa a versão simplificada, que continua legível em tamanho de ícone.
 * `escuro`: para fundos pretos (ganha um contorno para o quadrado não sumir).
 */
export function Simbolo({ tamanho = 32, escuro = false, className = "" }: { tamanho?: number; escuro?: boolean; className?: string }) {
  const fundo = escuro ? (
    <rect x="1" y="1" width="62" height="62" rx="13" fill="#171717" stroke="#3F3F46" strokeWidth="2" />
  ) : (
    <rect width="64" height="64" rx="14" fill="#0A0A0A" />
  );
  return (
    <svg aria-hidden width={tamanho} height={tamanho} viewBox="0 0 64 64" className={`shrink-0 ${className}`}>
      {fundo}
      {tamanho >= 28 ? (
        <>
          <rect x="13" y="14" width="11" height="11" rx="3" fill="#F5C400" />
          <path d="M15.8 19.8 18 22 21.4 17.6" fill="none" stroke="#0A0A0A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="30" y="17.5" width="21" height="4" rx="2" fill="#FFFFFF" />
          <rect x="14" y="28.5" width="9" height="9" rx="2.5" fill="none" stroke="#A1A1AA" strokeWidth="2" />
          <rect x="30" y="31" width="15" height="4" rx="2" fill="#A1A1AA" />
          <rect x="14" y="41.5" width="9" height="9" rx="2.5" fill="none" stroke="#A1A1AA" strokeWidth="2" />
          <rect x="30" y="44" width="18" height="4" rx="2" fill="#A1A1AA" />
        </>
      ) : (
        <>
          <rect x="12" y="13" width="13" height="13" rx="3" fill="#F5C400" />
          <rect x="30" y="17" width="22" height="5" rx="2.5" fill="#FFFFFF" />
          <rect x="30" y="30" width="16" height="5" rx="2.5" fill="#A1A1AA" />
          <rect x="30" y="43" width="19" height="5" rx="2.5" fill="#A1A1AA" />
        </>
      )}
    </svg>
  );
}

/** Marca completa: símbolo + "Minha Auditoria". `claro` = texto branco (para fundos escuros). */
export function Logo({ compacto = false, claro = true, tamanho = 30 }: { compacto?: boolean; claro?: boolean; tamanho?: number }) {
  return (
    <div className="flex items-center gap-2.5" role="img" aria-label="Minha Auditoria">
      <Simbolo tamanho={tamanho} escuro={claro} />
      {!compacto && (
        <span
          style={{ fontStretch: "92%" }}
          className={`text-[18px] leading-none tracking-tight whitespace-nowrap ${claro ? "text-white" : "text-ink"}`}
        >
          <span className="font-medium">Minha </span>
          <span className="font-extrabold">Auditoria</span>
        </span>
      )}
    </div>
  );
}
