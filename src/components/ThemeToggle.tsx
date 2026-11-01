"use client";

import { useState } from "react";

const CHAVE_TEMA = "peritus-theme";

type Tema = "light" | "dark";

function aplicarTema(tema: Tema) {
  document.documentElement.dataset.theme = tema;
  document.documentElement.style.colorScheme = tema;
  localStorage.setItem(CHAVE_TEMA, tema);
}

export default function ThemeToggle() {
  const [escuro, setEscuro] = useState(() =>
    typeof document === "undefined"
      ? false
      : document.documentElement.dataset.theme === "dark",
  );

  function alternarTema(ativarEscuro: boolean) {
    setEscuro(ativarEscuro);
    aplicarTema(ativarEscuro ? "dark" : "light");
  }

  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span>Modo Escuro</span>
      <span className="relative inline-flex items-center">
        <input
          type="checkbox"
          checked={escuro}
          onChange={(evento) => alternarTema(evento.target.checked)}
          className="peer sr-only"
          aria-label="Ativar modo escuro"
          suppressHydrationWarning
        />
        <span className="h-6 w-11 rounded-full bg-slate-300 transition-colors peer-checked:bg-blue-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600" />
        <span className="pointer-events-none absolute left-1 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
