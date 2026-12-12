export function Logo({ compacto = false }: { compacto?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand">
        <span className="font-display text-xl leading-none font-extrabold text-ink">FP</span>
        <span className="absolute -right-1 -bottom-1 h-3 w-3 rounded-sm border-2 border-ink bg-white" />
      </div>
      {!compacto && (
        <div className="leading-none">
          <div className="font-display text-[11px] font-semibold tracking-[0.25em] text-zinc-400 uppercase">Auditoria</div>
          <div className="font-display text-xl font-extrabold tracking-tight text-white uppercase">Fuscão Preto</div>
        </div>
      )}
    </div>
  );
}
