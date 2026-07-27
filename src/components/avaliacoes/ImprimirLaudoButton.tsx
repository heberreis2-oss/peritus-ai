"use client";

export function ImprimirLaudoButton() {
  function imprimir() {
    window.print();
  }

  return (
    <button
      type="button"
      onClick={imprimir}
      className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-700"
    >
      Imprimir laudo
    </button>
  );
}