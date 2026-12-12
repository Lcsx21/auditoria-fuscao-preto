"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Preferências de interface guardadas neste navegador (não vão para o banco). */
export const PREF_MENU_RECOLHIDO = "ma:menu-recolhido";

const EVENTO = "ma:preferencia";

function assinar(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENTO, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENTO, cb);
  };
}

/** Lê e grava uma preferência booleana, sincronizada entre componentes e abas. */
export function usePreferenciaBool(chave: string, padrao = false): [boolean, (v: boolean) => void] {
  const valor = useSyncExternalStore(
    assinar,
    () => {
      const v = localStorage.getItem(chave);
      return v === null ? padrao : v === "1";
    },
    () => padrao,
  );
  const definir = useCallback(
    (v: boolean) => {
      localStorage.setItem(chave, v ? "1" : "0");
      window.dispatchEvent(new Event(EVENTO));
    },
    [chave],
  );
  return [valor, definir];
}
