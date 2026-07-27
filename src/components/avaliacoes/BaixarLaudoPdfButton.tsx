"use client";

import { useState } from "react";

type Props = {
  avaliacaoId: string;
};

export function BaixarLaudoPdfButton({
  avaliacaoId,
}: Props) {
  const [loading, setLoading] = useState(false);

  async function baixar() {
    try {
      setLoading(true);

      const response = await fetch(
        `/api/laudo/${avaliacaoId}/pdf`,
      );

      if (!response.ok) {
        throw new Error();
      }

      const blob = await response.blob();

      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");

      a.href = url;
      a.download = `laudo-${avaliacaoId}.pdf`;

      a.click();

      URL.revokeObjectURL(url);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={baixar}
      disabled={loading}
      className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
    >
      {loading ? "Gerando PDF..." : "Baixar PDF"}
    </button>
  );
}