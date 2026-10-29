import { exigirSessaoPagina } from "@/lib/auth";
import { obterAmostraMercado } from "@/actions/amostraMercado";
import AmostraForm from "@/components/pesquisas/AmostraForm";
import FatoresHomogeneizacao from "@/components/pesquisas/FatoresHomogeneizacao";
import { prisma } from "@/lib/prisma";
import {
  justificativaTecnicaValida,
} from "@/lib/avaliacoes/comparativo";
import Link from "next/link";
import { notFound } from "next/navigation";

type EditarAmostraPageProps = {
  params: Promise<{
    id: string;
    pesquisaId: string;
    amostraId: string;
  }>;
};

type ValorNumerico =
  | number
  | {
      toNumber(): number;
    }
  | null;

type DiferencaComparabilidade = {
  campo: string;
  rotulo: string;
  avaliando: string;
  amostra: string;
};

function formatarNumero(
  valor: ValorNumerico,
  casasDecimais = 2,
) {
  if (valor === null) {
    return "";
  }

  const numero =
    typeof valor === "number"
      ? valor
      : valor.toNumber();

  return new Intl.NumberFormat(
    "pt-BR",
    {
      minimumFractionDigits:
        casasDecimais,
      maximumFractionDigits:
        casasDecimais,
    },
  ).format(numero);
}

function formatarNumeroComparacao(
  valor:
    | number
    | {
        toNumber(): number;
      }
    | null
    | undefined,
  sufixo = "",
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não informado";
  }

  const numero =
    typeof valor === "number"
      ? valor
      : valor.toNumber();

  return `${new Intl.NumberFormat(
    "pt-BR",
    {
      maximumFractionDigits: 2,
    },
  ).format(numero)}${sufixo}`;
}

function formatarInteiro(
  valor: number | null | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não informado";
  }

  return String(valor);
}

function formatarDataInput(
  valor: Date | null,
) {
  if (!valor) {
    return "";
  }

  const ano =
    valor.getFullYear();

  const mes =
    String(
      valor.getMonth() + 1,
    ).padStart(2, "0");

  const dia =
    String(
      valor.getDate(),
    ).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function normalizarTexto(
  valor: string | null | undefined,
) {
  return (valor ?? "")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      "",
    );
}

function formatarTipoImovel(
  valor: string | null | undefined,
) {
  if (!valor) {
    return "Não informado";
  }

  const rotulos: Record<
    string,
    string
  > = {
    APARTAMENTO:
      "Apartamento",
    CASA:
      "Casa",
    SOBRADO:
      "Sobrado",
    TERRENO:
      "Terreno",
    SALA_COMERCIAL:
      "Sala comercial",
    LOJA:
      "Loja",
    GALPAO:
      "Galpão",
    PREDIO:
      "Prédio",
    RURAL:
      "Rural",
    OUTRO:
      "Outro",
  };

  return (
    rotulos[
      normalizarTexto(valor)
    ] ?? valor
  );
}

function obterAreaAvaliando(imovel: {
  tipo: string;
  areaTerreno:
    | {
        toNumber(): number;
      }
    | null;
  areaConstruida:
    | {
        toNumber(): number;
      }
    | null;
  areaPrivativa:
    | {
        toNumber(): number;
      }
    | null;
}) {
  const tipo =
    normalizarTexto(imovel.tipo);

  if (
    tipo === "APARTAMENTO"
  ) {
    return (
      imovel.areaPrivativa ??
      imovel.areaConstruida ??
      imovel.areaTerreno
    );
  }

  if (tipo === "TERRENO") {
    return (
      imovel.areaTerreno ??
      imovel.areaConstruida ??
      imovel.areaPrivativa
    );
  }

  return (
    imovel.areaConstruida ??
    imovel.areaPrivativa ??
    imovel.areaTerreno
  );
}

function montarDiferencas({
  imovel,
  amostra,
}: {
  imovel: {
    tipo: string;
    quartos: number | null;
    suites: number | null;
    banheiros: number | null;
    vagas: number | null;
    areaTerreno:
      | {
          toNumber(): number;
        }
      | null;
    areaConstruida:
      | {
          toNumber(): number;
        }
      | null;
    areaPrivativa:
      | {
          toNumber(): number;
        }
      | null;
  };
  amostra: {
    tipoImovel: string | null;
    quartos: number | null;
    suites: number | null;
    banheiros: number | null;
    vagas: number | null;
    area:
      | {
          toNumber(): number;
        }
      | null;
  };
}) {
  const diferencas:
    DiferencaComparabilidade[] = [];

  if (
    amostra.tipoImovel &&
    normalizarTexto(
      imovel.tipo,
    ) !==
      normalizarTexto(
        amostra.tipoImovel,
      )
  ) {
    diferencas.push({
      campo: "tipo",
      rotulo:
        "Tipologia",
      avaliando:
        formatarTipoImovel(
          imovel.tipo,
        ),
      amostra:
        formatarTipoImovel(
          amostra.tipoImovel,
        ),
    });
  }

  if (
    imovel.quartos !== null &&
    amostra.quartos !== null &&
    imovel.quartos !==
      amostra.quartos
  ) {
    diferencas.push({
      campo: "quartos",
      rotulo:
        "Quartos",
      avaliando:
        formatarInteiro(
          imovel.quartos,
        ),
      amostra:
        formatarInteiro(
          amostra.quartos,
        ),
    });
  }

  if (
    imovel.suites !== null &&
    amostra.suites !== null &&
    imovel.suites !==
      amostra.suites
  ) {
    diferencas.push({
      campo: "suites",
      rotulo:
        "Suítes",
      avaliando:
        formatarInteiro(
          imovel.suites,
        ),
      amostra:
        formatarInteiro(
          amostra.suites,
        ),
    });
  }

  if (
    imovel.banheiros !== null &&
    amostra.banheiros !== null &&
    imovel.banheiros !==
      amostra.banheiros
  ) {
    diferencas.push({
      campo: "banheiros",
      rotulo:
        "Banheiros",
      avaliando:
        formatarInteiro(
          imovel.banheiros,
        ),
      amostra:
        formatarInteiro(
          amostra.banheiros,
        ),
    });
  }

  if (
    imovel.vagas !== null &&
    amostra.vagas !== null &&
    imovel.vagas !==
      amostra.vagas
  ) {
    diferencas.push({
      campo: "vagas",
      rotulo:
        "Vagas",
      avaliando:
        formatarInteiro(
          imovel.vagas,
        ),
      amostra:
        formatarInteiro(
          amostra.vagas,
        ),
    });
  }

  /*
   * Área é apresentada para análise,
   * mas não é tratada automaticamente
   * como pendência bloqueante.
   *
   * A diferença de área pode já estar
   * refletida no valor unitário e sua
   * necessidade de fator depende do
   * julgamento técnico do avaliador.
   */
  const areaAvaliando =
    obterAreaAvaliando(
      imovel,
    );

  if (
    areaAvaliando !== null &&
    amostra.area !== null
  ) {
    const areaAvaliandoNumero =
      areaAvaliando.toNumber();

    const areaAmostraNumero =
      amostra.area.toNumber();

    if (
      Math.abs(
        areaAvaliandoNumero -
          areaAmostraNumero,
      ) > 0.01
    ) {
      diferencas.push({
        campo: "area",
        rotulo:
          "Área",
        avaliando:
          formatarNumeroComparacao(
            areaAvaliando,
            " m²",
          ),
        amostra:
          formatarNumeroComparacao(
            amostra.area,
            " m²",
          ),
      });
    }
  }

  return diferencas;
}

export default async function EditarAmostraPage({
  params,
}: EditarAmostraPageProps) {
  await exigirSessaoPagina();

  const {
    id: avaliacaoId,
    pesquisaId,
    amostraId,
  } = await params;

  const [
    amostra,
    avaliacao,
  ] = await Promise.all([
    obterAmostraMercado(
      amostraId,
      pesquisaId,
      avaliacaoId,
    ),

    prisma.avaliacao.findUnique({
      where: {
        id: avaliacaoId,
      },

      select: {
        id: true,

        imovel: {
          select: {
            id: true,
            tipo: true,

            quartos: true,
            suites: true,
            banheiros: true,
            vagas: true,

            areaTerreno:
              true,
            areaConstruida:
              true,
            areaPrivativa:
              true,
          },
        },
      },
    }),
  ]);

  if (!amostra) {
    notFound();
  }

  const voltarUrl =
    `/avaliacoes/${avaliacaoId}` +
    `/pesquisas/${pesquisaId}`;

  const codigoAvaliacao =
    amostra.pesquisa.avaliacao
      ?.codigo ?? "Avaliação";

  const fatores =
    amostra
      .fatoresHomogeneizacao
      .map(
        (fator) => ({
          id: fator.id,

          codigo:
            fator.codigo,

          nome:
            fator.nome,

          valor:
            fator.valor.toString(),

          ordem:
            fator.ordem,

          observacoes:
            fator.observacoes,
        }),
      );

  const diferencas =
    avaliacao?.imovel
      ? montarDiferencas({
          imovel:
            avaliacao.imovel,

          amostra: {
            tipoImovel:
              amostra.tipoImovel,

            quartos:
              amostra.quartos,

            suites:
              amostra.suites,

            banheiros:
              amostra.banheiros,

            vagas:
              amostra.vagas,

            area:
              amostra.area,
          },
        })
      : [];

  const possuiFatores =
    fatores.length > 0;

  const possuiJustificativa =
    justificativaTecnicaValida(
      amostra.observacoes,
    );

  const diferencasBloqueantes =
    diferencas.filter(
      (item) =>
        item.campo !== "area",
    );

  const possuiDiferencas =
    diferencas.length > 0;

  const possuiDiferencasBloqueantes =
    diferencasBloqueantes.length >
    0;

  const codigosFatores =
    new Set(
      fatores.map(
        (fator) =>
          fator.codigo
            .trim()
            .toUpperCase(),
      ),
    );

  const codigoFatorPorCampo:
    Record<string, string | null> = {
      tipo: null,
      quartos: "QUARTOS",
      suites: "SUITES",
      banheiros: "BANHEIROS",
      vagas: "VAGAS",
    };

  const diferencasSemFator =
    diferencasBloqueantes.filter(
      (item) => {
        const codigoFator =
          codigoFatorPorCampo[
            item.campo
          ];

        return (
          !codigoFator ||
          !codigosFatores.has(
            codigoFator,
          )
        );
      },
    );

  const comparabilidadeTratada =
    diferencasSemFator.length === 0 ||
    possuiJustificativa;

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header>
        <Link
          href={voltarUrl}
          className="text-sm font-medium text-blue-700 transition hover:text-blue-800"
        >
          ← Voltar para a pesquisa
        </Link>

        <div className="mt-4">
          <p className="text-sm font-medium text-slate-500">
            {codigoAvaliacao}
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Editar amostra
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {amostra.pesquisa.titulo}
          </p>
        </div>
      </header>

      {avaliacao?.imovel ? (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Comparabilidade com o
                  imóvel avaliando
                </h2>

                <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
                  O sistema identifica
                  diferenças objetivas,
                  mas não define
                  coeficientes
                  automaticamente. A
                  decisão de aplicar ou
                  não um ajuste continua
                  sendo técnica e de
                  responsabilidade do
                  avaliador.
                </p>
              </div>

              <span
                className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-bold ${
                  comparabilidadeTratada
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                {!possuiDiferencasBloqueantes
                  ? "Sem pendência técnica"
                  : comparabilidadeTratada
                    ? "Tratamento informado"
                    : "Requer análise técnica"}
              </span>
            </div>
          </div>

          <div className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-3 py-3">
                      Característica
                    </th>

                    <th className="px-3 py-3">
                      Avaliando
                    </th>

                    <th className="px-3 py-3">
                      Amostra
                    </th>

                    <th className="px-3 py-3">
                      Situação
                    </th>
                  </tr>
                </thead>

                <tbody>
                  <tr className="border-b border-slate-100">
                    <td className="px-3 py-3 font-medium text-slate-700">
                      Tipologia
                    </td>

                    <td className="px-3 py-3">
                      {formatarTipoImovel(
                        avaliacao
                          .imovel
                          .tipo,
                      )}
                    </td>

                    <td className="px-3 py-3">
                      {formatarTipoImovel(
                        amostra.tipoImovel,
                      )}
                    </td>

                    <td className="px-3 py-3">
                      {normalizarTexto(
                        avaliacao
                          .imovel
                          .tipo,
                      ) ===
                      normalizarTexto(
                        amostra.tipoImovel,
                      ) ? (
                        <span className="font-semibold text-emerald-700">
                          Compatível
                        </span>
                      ) : (
                        <span className="font-semibold text-amber-700">
                          Diferente
                        </span>
                      )}
                    </td>
                  </tr>

                  <tr className="border-b border-slate-100">
                    <td className="px-3 py-3 font-medium text-slate-700">
                      Área
                    </td>

                    <td className="px-3 py-3">
                      {formatarNumeroComparacao(
                        obterAreaAvaliando(
                          avaliacao.imovel,
                        ),
                        " m²",
                      )}
                    </td>

                    <td className="px-3 py-3">
                      {formatarNumeroComparacao(
                        amostra.area,
                        " m²",
                      )}
                    </td>

                    <td className="px-3 py-3">
                      {diferencas.some(
                        (item) =>
                          item.campo ===
                          "area",
                      ) ? (
                        <span className="font-semibold text-amber-700">
                          Diferente
                        </span>
                      ) : (
                        <span className="font-semibold text-emerald-700">
                          Compatível
                        </span>
                      )}
                    </td>
                  </tr>

                  <tr className="border-b border-slate-100">
                    <td className="px-3 py-3 font-medium text-slate-700">
                      Quartos
                    </td>

                    <td className="px-3 py-3">
                      {formatarInteiro(
                        avaliacao
                          .imovel
                          .quartos,
                      )}
                    </td>

                    <td className="px-3 py-3">
                      {formatarInteiro(
                        amostra.quartos,
                      )}
                    </td>

                    <td className="px-3 py-3">
                      {diferencas.some(
                        (item) =>
                          item.campo ===
                          "quartos",
                      ) ? (
                        <span className="font-semibold text-amber-700">
                          Diferente
                        </span>
                      ) : (
                        <span className="font-semibold text-emerald-700">
                          Compatível
                        </span>
                      )}
                    </td>
                  </tr>

                  <tr className="border-b border-slate-100">
                    <td className="px-3 py-3 font-medium text-slate-700">
                      Suítes
                    </td>

                    <td className="px-3 py-3">
                      {formatarInteiro(
                        avaliacao
                          .imovel
                          .suites,
                      )}
                    </td>

                    <td className="px-3 py-3">
                      {formatarInteiro(
                        amostra.suites,
                      )}
                    </td>

                    <td className="px-3 py-3">
                      {diferencas.some(
                        (item) =>
                          item.campo ===
                          "suites",
                      ) ? (
                        <span className="font-semibold text-amber-700">
                          Diferente
                        </span>
                      ) : (
                        <span className="font-semibold text-emerald-700">
                          Compatível
                        </span>
                      )}
                    </td>
                  </tr>

                  <tr className="border-b border-slate-100">
                    <td className="px-3 py-3 font-medium text-slate-700">
                      Banheiros
                    </td>

                    <td className="px-3 py-3">
                      {formatarInteiro(
                        avaliacao
                          .imovel
                          .banheiros,
                      )}
                    </td>

                    <td className="px-3 py-3">
                      {formatarInteiro(
                        amostra.banheiros,
                      )}
                    </td>

                    <td className="px-3 py-3">
                      {diferencas.some(
                        (item) =>
                          item.campo ===
                          "banheiros",
                      ) ? (
                        <span className="font-semibold text-amber-700">
                          Diferente
                        </span>
                      ) : (
                        <span className="font-semibold text-emerald-700">
                          Compatível
                        </span>
                      )}
                    </td>
                  </tr>

                  <tr>
                    <td className="px-3 py-3 font-medium text-slate-700">
                      Vagas
                    </td>

                    <td className="px-3 py-3">
                      {formatarInteiro(
                        avaliacao
                          .imovel
                          .vagas,
                      )}
                    </td>

                    <td className="px-3 py-3">
                      {formatarInteiro(
                        amostra.vagas,
                      )}
                    </td>

                    <td className="px-3 py-3">
                      {diferencas.some(
                        (item) =>
                          item.campo ===
                          "vagas",
                      ) ? (
                        <span className="font-semibold text-amber-700">
                          Diferente
                        </span>
                      ) : (
                        <span className="font-semibold text-emerald-700">
                          Compatível
                        </span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {possuiDiferencas ? (
              <div
                className={`mt-6 rounded-lg border p-4 ${
                  comparabilidadeTratada
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-amber-300 bg-amber-50"
                }`}
              >
                <p
                  className={`text-sm font-bold ${
                    comparabilidadeTratada
                      ? "text-emerald-900"
                      : "text-amber-950"
                  }`}
                >
                  {!possuiDiferencasBloqueantes
                    ? "As diferenças apresentadas não exigem tratamento técnico obrigatório."
                    : comparabilidadeTratada
                      ? "As diferenças possuem tratamento técnico registrado."
                      : "Existem diferenças que precisam de tratamento técnico."}
                </p>

                <div className="mt-3 space-y-1 text-sm text-slate-700">
                  {diferencas.map(
                    (diferenca) => (
                      <p
                        key={
                          diferenca.campo
                        }
                      >
                        <strong>
                          {
                            diferenca.rotulo
                          }:
                        </strong>{" "}
                        avaliando{" "}
                        {
                          diferenca.avaliando
                        }{" "}
                        × amostra{" "}
                        {
                          diferenca.amostra
                        }
                      </p>
                    ),
                  )}
                </div>

                {possuiDiferencasBloqueantes &&
                !comparabilidadeTratada ? (
                  <>
                    <p className="mt-4 text-sm leading-6 text-amber-950">
                      Escolha uma das
                      alternativas abaixo.
                      Não é necessário
                      aplicar fator quando
                      tecnicamente não for
                      cabível, mas a
                      ausência do ajuste
                      deve ser
                      justificada.
                    </p>

                    <div className="mt-4 flex flex-wrap gap-3">
                      <a
                        href="#fatores-homogeneizacao"
                        className="inline-flex h-10 items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800"
                      >
                        Aplicar ajuste
                      </a>

                      <a
                        href="#dados-amostra"
                        className="inline-flex h-10 items-center justify-center rounded-lg border border-amber-400 bg-white px-4 text-sm font-semibold text-amber-900 transition hover:bg-amber-100"
                      >
                        Justificar sem
                        ajuste
                      </a>
                    </div>
                  </>
                ) : (
                  <div className="mt-4 text-sm text-emerald-900">
                    {possuiFatores ? (
                      <p>
                        ✓ Há{" "}
                        {fatores.length}{" "}
                        fator
                        {fatores.length ===
                        1
                          ? ""
                          : "es"}{" "}
                        de homogeneização
                        cadastrado
                        {fatores.length ===
                        1
                          ? ""
                          : "s"}
                        .
                      </p>
                    ) : null}

                    {possuiJustificativa ? (
                      <p>
                        ✓ Há justificativa
                        registrada nas
                        observações da
                        amostra.
                      </p>
                    ) : null}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-sm font-semibold text-emerald-900">
                  Não foram identificadas
                  diferenças objetivas nos
                  atributos cadastrados.
                </p>

                <p className="mt-1 text-sm leading-6 text-emerald-800">
                  Isso não elimina a
                  análise técnica de
                  localização, padrão,
                  conservação, idade,
                  posição e demais
                  características
                  relevantes.
                </p>
              </div>
            )}
          </div>
        </section>
      ) : null}

      <div id="dados-amostra">
        <AmostraForm
          avaliacaoId={
            avaliacaoId
          }
          pesquisaId={
            pesquisaId
          }
          amostraId={
            amostraId
          }
          modo="editar"
          valoresIniciais={{
            fonte:
              amostra.fonte ??
              "",

            dataColeta:
              formatarDataInput(
                amostra.dataColeta,
              ),

            endereco:
              amostra.endereco ??
              "",

            bairro:
              amostra.bairro ??
              "",

            cidade:
              amostra.cidade ??
              "",

            estado:
              amostra.estado ??
              "",

            tipoImovel:
              amostra.tipoImovel ??
              "",

            quartos:
              amostra.quartos ===
              null
                ? ""
                : String(
                    amostra.quartos,
                  ),

            suites:
              amostra.suites ===
              null
                ? ""
                : String(
                    amostra.suites,
                  ),

            banheiros:
              amostra.banheiros ===
              null
                ? ""
                : String(
                    amostra.banheiros,
                  ),

            vagas:
              amostra.vagas ===
              null
                ? ""
                : String(
                    amostra.vagas,
                  ),

            area:
              formatarNumero(
                amostra.area,
              ),

            valorOferta:
              formatarNumero(
                amostra.valorOferta,
              ),

            valorMetroQuadrado:
              formatarNumero(
                amostra
                  .valorMetroQuadrado,
              ),

            fatorOferta:
              formatarNumero(
                amostra.fatorOferta,
                4,
              ),

            valorHomogeneizado:
              formatarNumero(
                amostra
                  .valorHomogeneizado,
              ),

            link:
              amostra.link ??
              "",

            telefoneContato:
              amostra
                .telefoneContato ??
              "",

            observacoes:
              amostra.observacoes ??
              "",
          }}
        />
      </div>

      <div id="fatores-homogeneizacao">
        <FatoresHomogeneizacao
          avaliacaoId={
            avaliacaoId
          }
          pesquisaId={
            pesquisaId
          }
          amostraId={
            amostraId
          }
          tipoImovel={
            amostra.tipoImovel
          }
          fatores={fatores}
        />
      </div>
    </main>
  );
}
