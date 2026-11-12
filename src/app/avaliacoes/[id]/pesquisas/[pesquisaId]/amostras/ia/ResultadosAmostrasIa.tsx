"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";

import {
  importarAmostrasIa,
  type AmostraIaParaImportacao,
} from "@/actions/amostraMercado";

import type {
  AmostraCandidataIa,
  CompatibilidadeAmostraIa,
} from "@/lib/ia/pesquisaAmostras/tipos";

type ResultadosAmostrasIaProps = {
  candidatos: AmostraCandidataIa[];
  mensagemPesquisa?: string;
};

function formatarMoeda(
  valor: number | null | undefined,
) {
  if (
    valor === null ||
    valor === undefined ||
    !Number.isFinite(valor)
  ) {
    return "Não informado";
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(valor);
}

function formatarArea(
  valor: number | null | undefined,
) {
  if (
    valor === null ||
    valor === undefined ||
    !Number.isFinite(valor)
  ) {
    return "Não informado";
  }

  return `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor)} m²`;
}

function corCompatibilidade(
  compatibilidade: CompatibilidadeAmostraIa,
) {
  if (compatibilidade === "Alta") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (compatibilidade === "Média") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  return "border-slate-200 bg-slate-50 text-slate-600";
}

function converterDataParaIso(
  data: string | undefined,
) {
  if (!data) {
    return "";
  }

  const formatoIso =
    /^\d{4}-\d{2}-\d{2}$/;

  if (formatoIso.test(data)) {
    return data;
  }

  const partes = data.split("/");

  if (partes.length !== 3) {
    return "";
  }

  const [dia, mes, ano] = partes;

  if (!dia || !mes || !ano) {
    return "";
  }

  return `${ano}-${mes.padStart(
    2,
    "0",
  )}-${dia.padStart(2, "0")}`;
}

function formatarLocalizacao(
  amostra: AmostraCandidataIa,
) {
  const cidadeEstado = [
    amostra.cidade,
    amostra.estado,
  ]
    .filter(Boolean)
    .join("/");

  const partes = [
    amostra.endereco,
    amostra.bairro,
    cidadeEstado,
  ].filter(Boolean);

  return (
    partes.join(" — ") ||
    "Localização não informada"
  );
}

function transformarParaImportacao(
  amostra: AmostraCandidataIa,
): AmostraIaParaImportacao {
  const dataFonte =
    converterDataParaIso(
      amostra.dataColeta ?? undefined,
    );

  return {
    titulo: amostra.titulo,
    fonte: amostra.fonte,
    origem: amostra.origem ?? undefined,

    situacaoFonte: "OFERTA_ATIVA",

    dataVerificacaoFonte:
      dataFonte ||
      new Date().toISOString().slice(0, 10),

    dataColeta: dataFonte,

    endereco: amostra.endereco ?? undefined,

    bairro: amostra.bairro ?? undefined,
    cidade: amostra.cidade ?? undefined,
    estado: amostra.estado ?? undefined,

    tipoImovel: amostra.tipoImovel ?? undefined,

    quartos: amostra.quartos,
    suites: amostra.suites,
    banheiros: amostra.banheiros,
    vagas: amostra.vagas,

    /*
     * O modelo atual de AmostraMercado possui apenas
     * um campo genérico "area".
     *
     * Nesta etapa, utilizamos primeiro a área privativa,
     * que é a referência adequada para apartamentos.
     * Para as demais tipologias, usamos como alternativas
     * a área construída e a área do terreno.
     *
     * Nenhuma informação adicional de área é gravada
     * automaticamente em observações técnicas.
     */
    area:
      amostra.areaPrivativa ??
      amostra.areaConstruida ??
      amostra.areaTerreno,
    areaTerreno: amostra.areaTerreno,
    areaConstruida: amostra.areaConstruida,
    areaPrivativa: amostra.areaPrivativa,

    valorOferta: amostra.valorOferta,
    link: amostra.url,
    dataPublicacao: amostra.dataPublicacao ?? undefined,
    observacoesFonte: amostra.observacoesFonte ?? undefined,

    /*
     * IMPORTANTE:
     * observacoes não é preenchido automaticamente pela IA.
     *
     * No fluxo atual do PERITUS, esse campo também é utilizado
     * para registrar justificativas técnicas do avaliador.
     * Preenchê-lo automaticamente poderia fazer o sistema
     * interpretar que diferenças já receberam tratamento técnico.
     *
     * A IA apenas sugere/coleta dados. A justificativa técnica
     * permanece sob responsabilidade do avaliador.
     */
  };
}

export default function ResultadosAmostrasIa({
  candidatos,
  mensagemPesquisa,
}: ResultadosAmostrasIaProps) {
  const router = useRouter();

  const params = useParams<{
    id: string;
    pesquisaId: string;
  }>();

  const avaliacaoId = params.id;
  const pesquisaId = params.pesquisaId;

  const [selecionadas, setSelecionadas] =
    useState<string[]>([]);

  const [mensagem, setMensagem] =
    useState<string | null>(null);

  const [erros, setErros] =
    useState<string[]>([]);

  const [isPending, startTransition] =
    useTransition();

  const importacaoEmAndamentoRef =
    useRef(false);

  const quantidadeSelecionada =
    selecionadas.length;

  const todasSelecionadas = useMemo(
    () =>
      candidatos.length > 0 &&
      quantidadeSelecionada ===
        candidatos.length,
    [
      candidatos.length,
      quantidadeSelecionada,
    ],
  );

  function alternarAmostra(id: string) {
    setSelecionadas((atuais) => {
      if (atuais.includes(id)) {
        return atuais.filter(
          (item) => item !== id,
        );
      }

      return [...atuais, id];
    });
  }

  function alternarTodas() {
    if (todasSelecionadas) {
      setSelecionadas([]);
      return;
    }

    setSelecionadas(
      candidatos.map(
        (amostra) => amostra.id,
      ),
    );
  }

  function adicionarSelecionadas() {
    if (
      selecionadas.length === 0 ||
      isPending ||
      importacaoEmAndamentoRef.current
    ) {
      return;
    }

    /*
     * Trava síncrona contra cliques repetidos.
     *
     * Evita duas importações paralelas antes de
     * o estado isPending atualizar a interface.
     */
    importacaoEmAndamentoRef.current = true;

    const amostrasParaImportar =
      candidatos
        .filter((amostra) =>
          selecionadas.includes(
            amostra.id,
          ),
        )
        .map((amostra) =>
          transformarParaImportacao(amostra),
        );

    setMensagem(null);
    setErros([]);

    startTransition(async () => {
      try {
        const resultado =
          await importarAmostrasIa(
            avaliacaoId,
            pesquisaId,
            amostrasParaImportar,
          );

        if (!resultado.sucesso) {
          setMensagem(
            resultado.mensagem,
          );

          setErros(
            resultado.erros ?? [],
          );

          return;
        }

        setMensagem(
          resultado.mensagem,
        );

        setSelecionadas([]);

        if (
          resultado.pesquisaUrl
        ) {
          router.push(
            resultado.pesquisaUrl,
          );

          router.refresh();
        }
      } catch (error) {
        console.error(
          "Erro ao adicionar amostras selecionadas:",
          error,
        );

        setMensagem(
          "Não foi possível adicionar as amostras selecionadas à pesquisa.",
        );
      } finally {
        importacaoEmAndamentoRef.current =
          false;
      }
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-xl border border-blue-100 bg-blue-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold text-blue-950">
            {candidatos.length}{" "}
            {candidatos.length === 1
              ? "candidato encontrado"
              : "candidatos encontrados"}
          </p>

          <p className="mt-1 text-sm text-blue-700">
            {mensagemPesquisa ??
              "Os resultados encontrados permanecem como candidatos até a seleção do avaliador."}
          </p>
        </div>

        {candidatos.length > 0 && (
          <button
            type="button"
            onClick={alternarTodas}
            className="text-sm font-semibold text-blue-700 hover:underline"
          >
            {todasSelecionadas
              ? "Desmarcar todas"
              : "Selecionar todas"}
          </button>
        )}
      </div>

      {candidatos.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
          Nenhuma amostra candidata foi encontrada.
        </div>
      ) : (
        <div className="grid gap-4">
          {candidatos.map((amostra) => {
            const selecionada =
              selecionadas.includes(
                amostra.id,
              );

            return (
              <article
                key={amostra.id}
                className={[
                  "rounded-2xl border bg-white p-5 transition",
                  selecionada
                    ? "border-blue-400 ring-2 ring-blue-100"
                    : "border-slate-200 hover:border-slate-300",
                ].join(" ")}
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={[
                          "inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold",
                          corCompatibilidade(
                            amostra.compatibilidade,
                          ),
                        ].join(" ")}
                      >
                        Compatibilidade{" "}
                        {amostra.compatibilidade}
                      </span>

                      <span className="text-xs text-slate-500">
                        {amostra.dataColeta
                          ? `Coletado em ${amostra.dataColeta}`
                          : "Data de coleta não informada"}
                      </span>
                    </div>

                    <h3 className="mt-3 text-lg font-bold text-slate-900">
                      {amostra.titulo}
                    </h3>

                    {amostra.tipoImovel && (
                      <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-blue-700">
                        {amostra.tipoImovel}
                      </p>
                    )}

                    {amostra.condominio && (
                      <p className="mt-1 text-sm font-semibold text-slate-700">
                        Condomínio: {amostra.condominio}
                      </p>
                    )}

                    <p className="mt-1 text-sm font-medium text-slate-600">
                      {formatarLocalizacao(
                        amostra,
                      )}
                    </p>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Terreno
                        </p>

                        <p className="mt-1 font-semibold text-slate-900">
                          {formatarArea(
                            amostra.areaTerreno,
                          )}
                        </p>
                      </div>

                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Construção
                        </p>

                        <p className="mt-1 font-semibold text-slate-900">
                          {formatarArea(
                            amostra.areaConstruida,
                          )}
                        </p>
                      </div>

                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Área privativa
                        </p>

                        <p className="mt-1 font-semibold text-slate-900">
                          {formatarArea(
                            amostra.areaPrivativa,
                          )}
                        </p>
                      </div>

                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Suítes
                        </p>

                        <p className="mt-1 font-semibold text-slate-900">
                          {amostra.suites ??
                            "Não informado"}
                        </p>
                      </div>

                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Vagas
                        </p>

                        <p className="mt-1 font-semibold text-slate-900">
                          {amostra.vagas ??
                            "Não informado"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
                      <span>
                        Quartos:{" "}
                        <strong className="text-slate-900">
                          {amostra.quartos ??
                            "—"}
                        </strong>
                      </span>

                      <span>
                        Banheiros:{" "}
                        <strong className="text-slate-900">
                          {amostra.banheiros ??
                            "—"}
                        </strong>
                      </span>

                      <span>
                        Piscina:{" "}
                        <strong className="text-slate-900">
                          {amostra.possuiPiscina ===
                            null ||
                          amostra.possuiPiscina ===
                            undefined
                            ? "Não informado"
                            : amostra.possuiPiscina
                              ? "Sim"
                              : "Não"}
                        </strong>
                      </span>
                    </div>

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <div className="grid gap-3 lg:grid-cols-2">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            Fonte
                          </p>

                          <p className="mt-1 font-medium text-slate-900">
                            {amostra.fonte}
                          </p>

                          {amostra.origem && (
                            <p className="mt-1 text-xs text-slate-500">
                              {
                                amostra.origem
                              }
                            </p>
                          )}

                          {amostra.dataPublicacao && (
                            <p className="mt-1 text-xs text-slate-500">
                              Publicado em {amostra.dataPublicacao}
                            </p>
                          )}

                          {amostra.observacoesFonte && (
                            <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2">
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Informação da fonte
                              </p>
                              <p className="mt-1 text-sm text-slate-700">
                                {amostra.observacoesFonte}
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="lg:text-right">
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            Preço anunciado
                          </p>

                          <p className="mt-1 text-xl font-bold text-slate-900">
                            {formatarMoeda(
                              amostra.valorOferta,
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3">
                        <a
                          href={amostra.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-semibold text-blue-700 hover:underline"
                        >
                          Abrir fonte original ↗
                        </a>
                      </div>
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selecionada}
                      onChange={() =>
                        alternarAmostra(
                          amostra.id,
                        )
                      }
                      className="h-5 w-5 rounded border-slate-300"
                    />

                    <span className="text-sm font-semibold text-slate-700">
                      Selecionar
                    </span>
                  </label>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {mensagem && (
        <div
          className={[
            "rounded-xl border p-4 text-sm",
            erros.length > 0
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700",
          ].join(" ")}
        >
          <p className="font-semibold">
            {mensagem}
          </p>

          {erros.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {erros.map((erro) => (
                <li key={erro}>
                  {erro}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="sticky bottom-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-slate-900">
              {quantidadeSelecionada === 0
                ? "Nenhuma amostra selecionada"
                : `${quantidadeSelecionada} ${
                    quantidadeSelecionada === 1
                      ? "amostra selecionada"
                      : "amostras selecionadas"
                  }`}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Apenas as amostras aprovadas pelo avaliador serão
              adicionadas à pesquisa de mercado.
            </p>
          </div>

          <button
            type="button"
            onClick={adicionarSelecionadas}
            disabled={
              quantidadeSelecionada === 0 ||
              isPending
            }
            className="inline-flex h-11 items-center justify-center rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isPending
              ? "Adicionando..."
              : "Adicionar selecionadas à pesquisa"}
          </button>
        </div>
      </div>
    </div>
  );
}
