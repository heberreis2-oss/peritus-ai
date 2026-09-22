"use client";

import {
  excluirAvaliacaoAgora,
  manterAvaliacaoPorMais60Dias,
  restaurarAvaliacao,
} from "@/actions/avaliacoes";
import { useRouter } from "next/navigation";
import {
  useState,
  useTransition,
} from "react";

type RetencaoAvaliacaoActionsProps = {
  avaliacaoId: string;
  titulo: string;
  naLixeira?: boolean;
};

export function RetencaoAvaliacaoActions({
  avaliacaoId,
  titulo,
  naLixeira = false,
}: RetencaoAvaliacaoActionsProps) {
  const router = useRouter();
  const [pendente, iniciarTransicao] =
    useTransition();
  const [mensagem, setMensagem] =
    useState<string | null>(null);
  const [erro, setErro] =
    useState(false);

  function executar(
    acao: () => Promise<{
      sucesso: boolean;
      mensagem: string;
    }>,
  ) {
    setMensagem(null);
    iniciarTransicao(async () => {
      const resultado = await acao();
      setErro(!resultado.sucesso);
      setMensagem(resultado.mensagem);
      if (resultado.sucesso) {
        router.refresh();
      }
    });
  }

  function excluirDefinitivamente() {
    const confirmado = window.confirm(
      `Excluir definitivamente "${titulo}"?\n\nOs dados vinculados que não estiverem sendo usados em outro trabalho também serão removidos. Esta ação não pode ser desfeita.`,
    );

    if (confirmado) {
      executar(() =>
        excluirAvaliacaoAgora(
          avaliacaoId,
        ),
      );
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        {naLixeira ? (
          <>
            <button
              type="button"
              disabled={pendente}
              onClick={() =>
                executar(() =>
                  restaurarAvaliacao(
                    avaliacaoId,
                  ),
                )
              }
              className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-60"
            >
              Restaurar
            </button>

            <button
              type="button"
              disabled={pendente}
              onClick={excluirDefinitivamente}
              className="rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
            >
              Excluir definitivamente
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={pendente}
            onClick={() =>
              executar(() =>
                manterAvaliacaoPorMais60Dias(
                  avaliacaoId,
                ),
              )
            }
            className="rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-60"
          >
            Manter por mais 60 dias
          </button>
        )}
      </div>

      {mensagem ? (
        <p
          role={erro ? "alert" : "status"}
          className={`max-w-sm text-right text-xs ${
            erro
              ? "text-rose-700"
              : "text-emerald-700"
          }`}
        >
          {mensagem}
        </p>
      ) : null}
    </div>
  );
}
