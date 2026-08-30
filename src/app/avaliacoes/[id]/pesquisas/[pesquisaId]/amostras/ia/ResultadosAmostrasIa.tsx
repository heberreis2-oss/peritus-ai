"use client";

import { useMemo, useState, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";

import {
  importarAmostrasIa,
  type AmostraIaParaImportacao,
} from "@/actions/amostraMercado";

type AmostraCandidata = {
  id: string;
  compatibilidade: "Alta" | "Média" | "Baixa";
  titulo: string;
  bairro: string;
  cidade: string;
  estado: string;
  areaTerreno: number | null;
  areaConstruida: number | null;
  quartos: number | null;
  suites: number | null;
  banheiros: number | null;
  vagas: number | null;
  possuiPiscina: boolean | null;
  valorOferta: number;
  fonte: string;
  origem: string;
  url: string;
  dataColeta: string;
};

const AMOSTRAS_SIMULADAS: AmostraCandidata[] = [
  {
    id: "simulada-1",
    compatibilidade: "Alta",
    titulo: "Casa em condomínio",
    bairro: "Jardins de Monet Residence",
    cidade: "Maringá",
    estado: "PR",
    areaTerreno: 527.36,
    areaConstruida: 299.3,
    quartos: 4,
    suites: 4,
    banheiros: 5,
    vagas: 5,
    possuiPiscina: true,
    valorOferta: 3100000,
    fonte: "Imobiliária de exemplo",
    origem: "Site da imobiliária",
    url: "https://exemplo.com/amostra-1",
    dataColeta: "28/08/2026",
  },
  {
    id: "simulada-2",
    compatibilidade: "Alta",
    titulo: "Casa em condomínio",
    bairro: "Jardins de Monet Residence",
    cidade: "Maringá",
    estado: "PR",
    areaTerreno: 525,
    areaConstruida: 277.43,
    quartos: 3,
    suites: 3,
    banheiros: 4,
    vagas: 2,
    possuiPiscina: true,
    valorOferta: 2500000,
    fonte: "Portal imobiliário de exemplo",
    origem: "Portal imobiliário",
    url: "https://exemplo.com/amostra-2",
    dataColeta: "28/08/2026",
  },
  {
    id: "simulada-3",
    compatibilidade: "Alta",
    titulo: "Casa em condomínio",
    bairro: "Jardins de Monet Residence",
    cidade: "Maringá",
    estado: "PR",
    areaTerreno: 530,
    areaConstruida: 305,
    quartos: 4,
    suites: 3,
    banheiros: 5,
    vagas: 4,
    possuiPiscina: true,
    valorOferta: 3200000,
    fonte: "Imobiliária de exemplo",
    origem: "Site da imobiliária",
    url: "https://exemplo.com/amostra-3",
    dataColeta: "28/08/2026",
  },
  {
    id: "simulada-4",
    compatibilidade: "Média",
    titulo: "Casa em condomínio",
    bairro: "Jardins de Monet Residence",
    cidade: "Maringá",
    estado: "PR",
    areaTerreno: 510,
    areaConstruida: 292,
    quartos: 4,
    suites: 3,
    banheiros: 4,
    vagas: 4,
    possuiPiscina: true,
    valorOferta: 2980000,
    fonte: "Portal imobiliário de exemplo",
    origem: "Portal imobiliário",
    url: "https://exemplo.com/amostra-4",
    dataColeta: "28/08/2026",
  },
  {
    id: "simulada-5",
    compatibilidade: "Média",
    titulo: "Casa em condomínio",
    bairro: "Jardins de Monet Residence",
    cidade: "Maringá",
    estado: "PR",
    areaTerreno: 500,
    areaConstruida: 293,
    quartos: 3,
    suites: 3,
    banheiros: 4,
    vagas: 4,
    possuiPiscina: true,
    valorOferta: 3000000,
    fonte: "Imobiliária de exemplo",
    origem: "Site da imobiliária",
    url: "https://exemplo.com/amostra-5",
    dataColeta: "28/08/2026",
  },
];

function formatarMoeda(valor: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(valor);
}

function formatarArea(valor: number | null) {
  if (valor === null) {
    return "Não informado";
  }

  return `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor)} m²`;
}

function corCompatibilidade(
  compatibilidade: AmostraCandidata["compatibilidade"],
) {
  if (compatibilidade === "Alta") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (compatibilidade === "Média") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  return "border-slate-200 bg-slate-50 text-slate-600";
}

function converterDataParaIso(data: string) {
  const partes = data.split("/");

  if (partes.length !== 3) {
    return "";
  }

  const [dia, mes, ano] = partes;

  if (!dia || !mes || !ano) {
    return "";
  }

  return `${ano}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`;
}

function transformarParaImportacao(
  amostra: AmostraCandidata,
): AmostraIaParaImportacao {
  return {
    fonte: amostra.fonte,
    dataColeta: converterDataParaIso(amostra.dataColeta),
    bairro: amostra.bairro,
    cidade: amostra.cidade,
    estado: amostra.estado,
    tipoImovel: "CASA",
    quartos: amostra.quartos,
    suites: amostra.suites,
    banheiros: amostra.banheiros,
    vagas: amostra.vagas,

    /*
     * O modelo atual de AmostraMercado possui
     * apenas um campo genérico "area".
     *
     * Nesta etapa, usamos a área construída
     * como área comparativa quando disponível.
     * A área do terreno continua preservada
     * nas observações para conferência do avaliador.
     */
    area:
      amostra.areaConstruida ??
      amostra.areaTerreno,

    valorOferta: amostra.valorOferta,
    link: amostra.url,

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

export default function ResultadosAmostrasIa() {
  const router = useRouter();
  const params = useParams<{
    id: string;
    pesquisaId: string;
  }>();

  const avaliacaoId = params.id;
  const pesquisaId = params.pesquisaId;

  const [selecionadas, setSelecionadas] = useState<string[]>([]);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [erros, setErros] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  const quantidadeSelecionada = selecionadas.length;

  const todasSelecionadas = useMemo(
    () =>
      AMOSTRAS_SIMULADAS.length > 0 &&
      quantidadeSelecionada === AMOSTRAS_SIMULADAS.length,
    [quantidadeSelecionada],
  );

  function alternarAmostra(id: string) {
    setSelecionadas((atuais) => {
      if (atuais.includes(id)) {
        return atuais.filter((item) => item !== id);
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
      AMOSTRAS_SIMULADAS.map((amostra) => amostra.id),
    );
  }

  function adicionarSelecionadas() {
    if (
      selecionadas.length === 0 ||
      isPending
    ) {
      return;
    }

    const amostrasParaImportar =
      AMOSTRAS_SIMULADAS
        .filter((amostra) =>
          selecionadas.includes(
            amostra.id,
          ),
        )
        .map(
          transformarParaImportacao,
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
      }
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-xl border border-blue-100 bg-blue-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold text-blue-950">
            {AMOSTRAS_SIMULADAS.length} candidatos encontrados
          </p>

          <p className="mt-1 text-sm text-blue-700">
            Resultados simulados para desenvolvimento da interface.
            Nenhuma API está sendo utilizada nesta etapa.
          </p>
        </div>

        <button
          type="button"
          onClick={alternarTodas}
          className="text-sm font-semibold text-blue-700 hover:underline"
        >
          {todasSelecionadas
            ? "Desmarcar todas"
            : "Selecionar todas"}
        </button>
      </div>

      <div className="grid gap-4">
        {AMOSTRAS_SIMULADAS.map((amostra) => {
          const selecionada = selecionadas.includes(amostra.id);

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
                      Compatibilidade {amostra.compatibilidade}
                    </span>

                    <span className="text-xs text-slate-500">
                      Coletado em {amostra.dataColeta}
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-bold text-slate-900">
                    {amostra.titulo}
                  </h3>

                  <p className="mt-1 text-sm font-medium text-slate-600">
                    {amostra.bairro} — {amostra.cidade}/
                    {amostra.estado}
                  </p>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Terreno
                      </p>

                      <p className="mt-1 font-semibold text-slate-900">
                        {formatarArea(amostra.areaTerreno)}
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
                        Suítes
                      </p>

                      <p className="mt-1 font-semibold text-slate-900">
                        {amostra.suites ?? "Não informado"}
                      </p>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Vagas
                      </p>

                      <p className="mt-1 font-semibold text-slate-900">
                        {amostra.vagas ?? "Não informado"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
                    <span>
                      Quartos:{" "}
                      <strong className="text-slate-900">
                        {amostra.quartos ?? "—"}
                      </strong>
                    </span>

                    <span>
                      Banheiros:{" "}
                      <strong className="text-slate-900">
                        {amostra.banheiros ?? "—"}
                      </strong>
                    </span>

                    <span>
                      Piscina:{" "}
                      <strong className="text-slate-900">
                        {amostra.possuiPiscina === null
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

                        <p className="mt-1 text-xs text-slate-500">
                          {amostra.origem}
                        </p>
                      </div>

                      <div className="lg:text-right">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Preço anunciado
                        </p>

                        <p className="mt-1 text-xl font-bold text-slate-900">
                          {formatarMoeda(amostra.valorOferta)}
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
                      alternarAmostra(amostra.id)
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