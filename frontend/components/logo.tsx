/** Marca: bloco amarelo + nome por extenso. */
export function Logo({ compacto = false, claro = true }: { compacto?: boolean; claro?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="h-[18px] w-[18px] shrink-0 bg-brand" aria-hidden />
      {!compacto && (
        <span className={`text-[17px] leading-none font-semibold tracking-tight ${claro ? "text-white" : "text-ink"}`}>
          Minha Auditoria
        </span>
      )}
    </div>
  );
}
