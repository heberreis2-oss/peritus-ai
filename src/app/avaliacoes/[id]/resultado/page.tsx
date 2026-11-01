import { exigirSessaoPagina } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BaixarLaudoPdfButton } from "@/components/avaliacoes/BaixarLaudoPdfButton";
import { ArredondamentoValorForm } from "@/components/avaliacoes/ArredondamentoValorForm";

import { salvarResultadoAvaliacao } from "@/actions/conclusaoAvaliacao";
import { obterPesquisaPrincipal } from "@/actions/pesquisaMercado";
import { prisma } from "@/lib/prisma";
import { concluirAvaliacao } from "@/lib/calculos/conclusaoAvaliacao";
import { classificarFundamentacaoFatores } from "@/lib/avaliacoes/classificacao/fundamentacaoFatores";
import { classificarPrecisao } from "@/lib/avaliacoes/classificacao/precisao";

type ResultadoPageProps = {
  params: Promise<{
    id: string;
  }>;
};

type ValorDecimal = {
  toString(): string;
};

function converterNumero(
  valor: number | ValorDecimal | null | undefined,
) {
  if (valor === null || valor === undefined) {
    return null;
  }

  const numero =
    typeof valor === "number"
      ? valor
      : Number(valor.toString());

  return Number.isFinite(numero)
    ? numero
    : null;
}

function formatarMoeda(
  valor: number | null | undefined,
) {
  if (valor === null || valor === undefined) {
    return "Não calculado";
  }

  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatarNumero(
  valor: number | null | undefined,
  casasDecimais = 2,
) {
  if (valor === null || valor === undefined) {
    return "Não informado";
  }

  return valor.toLocaleString("pt-BR", {
    minimumFractionDigits: casasDecimais,
    maximumFractionDigits: casasDecimais,
  });
}

function formatarPercentual(
  valor: number | null | undefined,
) {
  if (valor === null || valor === undefined) {
    return "Não calculado";
  }

  return `${formatarNumero(valor)}%`;
}

function formatarData(
  valor: Date | null | undefined,
) {
  if (!valor) {
    return "Não informada";
  }

  return valor.toLocaleDateString("pt-BR");
}

function normalizarMetodo(
  metodo: string | null | undefined,
) {
  return (
    metodo
      ?.trim()
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") ??
    ""
  );
}

function obterAreaAvalianda(imovel: {
  tipo: string;
  areaTerreno: ValorDecimal | null;
  areaConstruida: ValorDecimal | null;
  areaPrivativa: ValorDecimal | null;
}) {
  const areaTerreno = converterNumero(
    imovel.areaTerreno,
  );

  const areaConstruida = converterNumero(
    imovel.areaConstruida,
  );

  const areaPrivativa = converterNumero(
    imovel.areaPrivativa,
  );

  if (imovel.tipo === "TERRENO") {
    return {
      valor:
        areaTerreno ??
        areaConstruida ??
        areaPrivativa ??
        0,

      descricao: "Área do terreno",
    };
  }

  if (imovel.tipo === "APARTAMENTO") {
    return {
      valor:
        areaPrivativa ??
        areaConstruida ??
        areaTerreno ??
        0,

      descricao: "Área privativa",
    };
  }

  return {
    valor:
      areaConstruida ??
      areaPrivativa ??
      areaTerreno ??
      0,

    descricao: "Área construída",
  };
}

function CardIndicador({
  titulo,
  valor,
  descricao,
}: {
  titulo: string;
  valor: string;
  descricao?: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-zinc-500">
        {titulo}
      </p>

      <p className="mt-2 text-2xl font-bold text-zinc-900">
        {valor}
      </p>

      {descricao ? (
        <p className="mt-1 text-sm text-zinc-500">
          {descricao}
        </p>
      ) : null}
    </div>
  );
}

function LinhaInformacao({
  titulo,
  valor,
}: {
  titulo: string;
  valor: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 border-b border-zinc-100 py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <dt className="text-sm font-medium text-zinc-500">
        {titulo}
      </dt>

      <dd className="text-sm font-semibold text-zinc-900 sm:text-right">
        {valor}
      </dd>
    </div>
  );
}

export default async function ResultadoPage({
  params,
}: ResultadoPageProps) {
  await exigirSessaoPagina();

  const { id } = await params;

  const [avaliacao, pesquisa] =
    await Promise.all([
      prisma.avaliacao.findUnique({
        where: {
          id,
        },

        include: {
          cliente: {
            select: {
              id: true,
              nome: true,
              cpfCnpj: true,
            },
          },

          imovel: {
            select: {
              id: true,
              codigo: true,
              titulo: true,
              tipo: true,
              logradouro: true,
              numero: true,
              complemento: true,
              bairro: true,
              cidade: true,
              estado: true,
              areaTerreno: true,
              areaConstruida: true,
              areaPrivativa: true,
              quartos: true,
              suites: true,
              banheiros: true,
              vagas: true,
              anoConstrucao: true,
              padraoConstrutivo: true,
              conservacao: true,
            },
          },

          calculoEvolutivo: {
            select: {
              pesquisaMercadoId: true,
              valorUnitarioTerreno: true,
              areaTerrenoAdotada: true,
              valorTerreno: true,
              areaConstruida: true,
              justificativaAreaAdotada: true,
              custoUnitario: true,
              fatorDepreciacao: true,
              valorBenfeitorias: true,
              fatorComercializacao: true,
              valorCalculado: true,
              valorAdotado: true,
              observacoes: true,
            },
          },

          calculoQuantificacaoCusto: {
            select: {
              areaConstruida: true,
              justificativaAreaAdotada: true,
              custoUnitario: true,
              custoReproducao: true,
              fatorDepreciacao: true,
              valorCalculado: true,
              valorAdotado: true,
              fonteCusto: true,
              observacoes: true,
            },
          },
        },
      }),

      obterPesquisaPrincipal(id),
    ]);

  if (!avaliacao) {
    notFound();
  }

  const endereco = avaliacao.imovel
    ? [
        avaliacao.imovel.logradouro,
        avaliacao.imovel.numero,
        avaliacao.imovel.complemento,
        avaliacao.imovel.bairro,
        avaliacao.imovel.cidade,
        avaliacao.imovel.estado,
      ]
        .filter(Boolean)
        .join(", ")
    : "Imóvel não vinculado";

  const area = avaliacao.imovel
    ? obterAreaAvalianda(avaliacao.imovel)
    : {
        valor: 0,
        descricao: "Área avalianda",
      };

  const metodoNormalizado =
    normalizarMetodo(
      avaliacao.metodoAvaliacao,
    );

  const metodoEvolutivo =
    metodoNormalizado.includes(
      "EVOLUTIVO",
    );

  const metodoQuantificacaoCusto =
    metodoNormalizado.includes(
      "QUANTIFICACAO",
    ) ||
    metodoNormalizado.includes(
      "CUSTO",
    );

  /*
   * O cálculo estatístico genérico fica
   * reservado aos métodos que realmente
   * determinam o valor diretamente pela
   * pesquisa de mercado.
   *
   * Evolutivo e Quantificação possuem
   * memórias próprias.
   */
  const resultado =
    !metodoEvolutivo &&
    !metodoQuantificacaoCusto &&
    pesquisa &&
    avaliacao.imovel
      ? concluirAvaliacao({
          areaAvalianda: area.valor,

          amostras: pesquisa.amostras
            .filter((amostra) => amostra.decisaoUso === "ADOTADA")
            .map(
            (amostra) => ({
              id: amostra.id,
              valorHomogeneizado:
                amostra.valorHomogeneizado,
            }),
          ),

          valorPretendido: converterNumero(
            avaliacao.valorAvaliado,
          ),
        })
      : null;

  /*
   * =========================================================
   * MÉTODO EVOLUTIVO
   * =========================================================
   */

  const calculoEvolutivo =
    avaliacao.calculoEvolutivo;

  const pesquisaEvolutivo =
    metodoEvolutivo &&
    calculoEvolutivo?.pesquisaMercadoId
      ? await prisma.pesquisaMercado.findFirst({
          where: {
            id:
              calculoEvolutivo.pesquisaMercadoId,

            avaliacaoId:
              id,
          },

          select: {
            id: true,
            codigo: true,
            titulo: true,
            tipologia: true,
            dataPesquisa: true,
            bairroRegiao: true,
            cidade: true,
            estado: true,

            amostras: {
              select: {
                id: true,
                decisaoUso: true,
                valorHomogeneizado:
                  true,
              },
            },
          },
        })
      : null;

  const areaTerrenoEvolutivo =
    converterNumero(
      calculoEvolutivo
        ?.areaTerrenoAdotada,
    );

  const valorUnitarioTerrenoEvolutivo =
    converterNumero(
      calculoEvolutivo
        ?.valorUnitarioTerreno,
    );

  const valorTerrenoEvolutivo =
    converterNumero(
      calculoEvolutivo
        ?.valorTerreno,
    );

  const areaConstruidaEvolutivo =
    converterNumero(
      calculoEvolutivo
        ?.areaConstruida,
    );

  const custoUnitarioEvolutivo =
    converterNumero(
      calculoEvolutivo
        ?.custoUnitario,
    );

  const fatorDepreciacaoEvolutivo =
    converterNumero(
      calculoEvolutivo
        ?.fatorDepreciacao,
    );

  const valorBenfeitoriasEvolutivo =
    converterNumero(
      calculoEvolutivo
        ?.valorBenfeitorias,
    );

  const fatorComercializacaoEvolutivo =
    converterNumero(
      calculoEvolutivo
        ?.fatorComercializacao,
    );

  const valorCalculadoEvolutivo =
    converterNumero(
      calculoEvolutivo
        ?.valorCalculado,
    );

  const valorAdotadoEvolutivo =
    converterNumero(
      calculoEvolutivo
        ?.valorAdotado,
    ) ??
    valorCalculadoEvolutivo;

  const custoReproducaoEvolutivo =
    areaConstruidaEvolutivo !== null &&
    custoUnitarioEvolutivo !== null
      ? areaConstruidaEvolutivo *
        custoUnitarioEvolutivo
      : null;

  const subtotalEvolutivo =
    valorTerrenoEvolutivo !== null &&
    valorBenfeitoriasEvolutivo !== null
      ? valorTerrenoEvolutivo +
        valorBenfeitoriasEvolutivo
      : null;

  const calculoDisponivelEvolutivo =
    metodoEvolutivo &&
    calculoEvolutivo !== null &&
    valorAdotadoEvolutivo !== null;

  /*
   * =========================================================
   * QUANTIFICAÇÃO DO CUSTO
   * =========================================================
   */

  const calculoQuantificacao =
    avaliacao.calculoQuantificacaoCusto;

  const areaConstruidaQuantificacao =
    converterNumero(
      calculoQuantificacao
        ?.areaConstruida,
    );

  const areaConstruidaCadastrada =
    converterNumero(
      avaliacao.imovel?.areaConstruida,
    );

  const existeDivergenciaArea =
    areaConstruidaCadastrada !== null &&
    areaConstruidaQuantificacao !== null &&
    Math.abs(
      areaConstruidaCadastrada -
        areaConstruidaQuantificacao,
    ) > 0.0001;

  const custoUnitarioQuantificacao =
    converterNumero(
      calculoQuantificacao
        ?.custoUnitario,
    );

  const custoReproducaoQuantificacao =
    converterNumero(
      calculoQuantificacao
        ?.custoReproducao,
    );

  const fatorDepreciacaoQuantificacao =
    converterNumero(
      calculoQuantificacao
        ?.fatorDepreciacao,
    );

  const valorCalculadoQuantificacao =
    converterNumero(
      calculoQuantificacao
        ?.valorCalculado,
    );

  const valorAdotadoQuantificacao =
    converterNumero(
      calculoQuantificacao
        ?.valorAdotado,
    ) ??
    valorCalculadoQuantificacao;

  const calculoDisponivelQuantificacao =
    metodoQuantificacaoCusto &&
    calculoQuantificacao !== null &&
    valorAdotadoQuantificacao !== null;

  const calculoDisponivel =
    metodoEvolutivo
      ? calculoDisponivelEvolutivo
      : metodoQuantificacaoCusto
        ? calculoDisponivelQuantificacao
        : resultado?.determinacao
            .calculado === true;

  /*
   * =========================================================
   * RESULTADO — MÉTODO EVOLUTIVO
   * =========================================================
   */

  if (metodoEvolutivo) {
    const areaConstruidaCadastradaEvolutivo =
      converterNumero(
        avaliacao.imovel?.areaConstruida,
      );

    const existeDivergenciaAreaEvolutivo =
      areaConstruidaCadastradaEvolutivo !== null &&
      areaConstruidaEvolutivo !== null &&
      Math.abs(
        areaConstruidaCadastradaEvolutivo -
          areaConstruidaEvolutivo,
      ) > 0.0001;

    const percentualDepreciacaoEvolutivo =
      fatorDepreciacaoEvolutivo !== null
        ? (
            1 -
            fatorDepreciacaoEvolutivo
          ) *
          100
        : null;

    return (
      <main className="min-h-screen bg-zinc-50">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-zinc-500">
                <Link
                  href="/avaliacoes"
                  className="transition hover:text-zinc-900"
                >
                  Avaliações
                </Link>

                <span>/</span>

                <Link
                  href={`/avaliacoes/${id}`}
                  className="transition hover:text-zinc-900"
                >
                  {avaliacao.codigo}
                </Link>

                <span>/</span>

                <span>
                  Resultado
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
                Resultado da avaliação
              </h1>

              <p className="mt-1 text-sm text-zinc-500">
                {avaliacao.titulo}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={`/avaliacoes/${id}/editar`}
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-100"
              >
                Editar cálculo
              </Link>

              <Link
                href={`/avaliacoes/${id}/laudo`}
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-100"
              >
                Visualizar laudo
              </Link>

              <BaixarLaudoPdfButton
                avaliacaoId={id}
              />

              <Link
                href={`/avaliacoes/${id}`}
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-100"
              >
                Voltar à avaliação
              </Link>

              {pesquisaEvolutivo ? (
                <Link
                  href={`/avaliacoes/${id}/pesquisas/${pesquisaEvolutivo.id}`}
                  className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-700"
                >
                  Abrir pesquisa do terreno
                </Link>
              ) : null}
            </div>
          </header>

          {!calculoEvolutivo ? (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
              <h2 className="font-semibold text-amber-900">
                Cálculo evolutivo ainda não preenchido
              </h2>

              <p className="mt-1 text-sm text-amber-800">
                Abra a edição da avaliação e preencha os dados do Método Evolutivo.
              </p>
            </div>
          ) : null}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <CardIndicador
              titulo="Valor do terreno"
              valor={formatarMoeda(
                valorTerrenoEvolutivo,
              )}
              descricao="Pesquisa de mercado × área do terreno"
            />

            <CardIndicador
              titulo="Benfeitorias"
              valor={formatarMoeda(
                valorBenfeitoriasEvolutivo,
              )}
              descricao="Construção após depreciação"
            />

            <CardIndicador
              titulo="Fator de comercialização"
              valor={
                fatorComercializacaoEvolutivo !==
                null
                  ? formatarNumero(
                      fatorComercializacaoEvolutivo,
                      4,
                    )
                  : "Não informado"
              }
              descricao="Aplicado ao terreno + benfeitorias"
            />

            <CardIndicador
              titulo="Valor adotado"
              valor={formatarMoeda(
                valorAdotadoEvolutivo,
              )}
              descricao="Valor final do imóvel"
            />
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold text-zinc-900">
                Dados da avaliação
              </h2>

              <dl className="mt-3">
                <LinhaInformacao
                  titulo="Código"
                  valor={
                    avaliacao.codigo
                  }
                />

                <LinhaInformacao
                  titulo="Cliente"
                  valor={
                    avaliacao.cliente
                      ?.nome ??
                    "Não vinculado"
                  }
                />

                <LinhaInformacao
                  titulo="Finalidade"
                  valor={
                    avaliacao.finalidade
                  }
                />

                <LinhaInformacao
                  titulo="Status"
                  valor={
                    avaliacao.status
                  }
                />

                <LinhaInformacao
                  titulo="Data de referência"
                  valor={formatarData(
                    avaliacao.dataReferencia,
                  )}
                />

                <LinhaInformacao
                  titulo="Método"
                  valor={
                    avaliacao.metodoAvaliacao ??
                    "Método evolutivo"
                  }
                />

                <LinhaInformacao
                  titulo="Responsável técnico"
                  valor={
                    avaliacao.responsavelTecnico ??
                    "Não informado"
                  }
                />

                <LinhaInformacao
                  titulo="Registro profissional"
                  valor={
                    avaliacao.registroProfissional ??
                    "Não informado"
                  }
                />
              </dl>
            </section>

            <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold text-zinc-900">
                Imóvel avaliando
              </h2>

              <dl className="mt-3">
                <LinhaInformacao
                  titulo="Imóvel"
                  valor={
                    avaliacao.imovel
                      ?.titulo ??
                    "Não vinculado"
                  }
                />

                <LinhaInformacao
                  titulo="Código"
                  valor={
                    avaliacao.imovel
                      ?.codigo ??
                    "Não informado"
                  }
                />

                <LinhaInformacao
                  titulo="Tipologia"
                  valor={
                    avaliacao.imovel
                      ?.tipo ??
                    "Não informada"
                  }
                />

                <LinhaInformacao
                  titulo="Endereço"
                  valor={endereco}
                />

                <LinhaInformacao
                  titulo="Área do terreno cadastrada"
                  valor={
                    avaliacao.imovel
                      ? `${formatarNumero(
                          converterNumero(
                            avaliacao.imovel
                              .areaTerreno,
                          ),
                        )} m²`
                      : "Não informada"
                  }
                />

                <LinhaInformacao
                  titulo="Área do terreno utilizada"
                  valor={
                    areaTerrenoEvolutivo !==
                    null
                      ? `${formatarNumero(
                          areaTerrenoEvolutivo,
                        )} m²`
                      : "Não informada"
                  }
                />

                <LinhaInformacao
                  titulo="Área construída cadastrada"
                  valor={
                    areaConstruidaCadastradaEvolutivo !==
                    null
                      ? `${formatarNumero(
                          areaConstruidaCadastradaEvolutivo,
                        )} m²`
                      : "Não informada"
                  }
                />

                <LinhaInformacao
                  titulo="Área construída adotada"
                  valor={
                    areaConstruidaEvolutivo !==
                    null
                      ? `${formatarNumero(
                          areaConstruidaEvolutivo,
                        )} m²`
                      : "Não informada"
                  }
                />
              </dl>
            </section>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-zinc-900">
                    Pesquisa de mercado do terreno
                  </h2>

                  <p className="mt-1 text-sm text-zinc-500">
                    Fundamentação do valor unitário do terreno utilizado no Método Evolutivo.
                  </p>
                </div>

                {pesquisaEvolutivo ? (
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                    Utilizada
                  </span>
                ) : null}
              </div>

              <dl className="mt-3">
                <LinhaInformacao
                  titulo="Pesquisa"
                  valor={
                    pesquisaEvolutivo
                      ?.titulo ??
                    "Não definida"
                  }
                />

                <LinhaInformacao
                  titulo="Código"
                  valor={
                    pesquisaEvolutivo
                      ?.codigo ??
                    "Não informado"
                  }
                />

                <LinhaInformacao
                  titulo="Tipologia"
                  valor={
                    pesquisaEvolutivo
                      ?.tipologia ??
                    "Não informada"
                  }
                />

                <LinhaInformacao
                  titulo="Data da pesquisa"
                  valor={formatarData(
                    pesquisaEvolutivo
                      ?.dataPesquisa,
                  )}
                />

                <LinhaInformacao
                  titulo="Região"
                  valor={
                    [
                      pesquisaEvolutivo
                        ?.bairroRegiao,

                      pesquisaEvolutivo
                        ?.cidade,

                      pesquisaEvolutivo
                        ?.estado,
                    ]
                      .filter(
                        Boolean,
                      )
                      .join(", ") ||
                    "Não informada"
                  }
                />

                <LinhaInformacao
                  titulo="Elementos utilizados"
                  valor={
                    pesquisaEvolutivo
                      ?.amostras.length ??
                    0
                  }
                />

                <LinhaInformacao
                  titulo="Valor unitário de referência"
                  valor={
                    valorUnitarioTerrenoEvolutivo !==
                    null
                      ? `${formatarMoeda(
                          valorUnitarioTerrenoEvolutivo,
                        )}/m²`
                      : "Não calculado"
                  }
                />
              </dl>

              {areaTerrenoEvolutivo !==
                null &&
              valorUnitarioTerrenoEvolutivo !==
                null &&
              valorTerrenoEvolutivo !==
                null ? (
                <div className="mt-5 rounded-lg bg-zinc-100 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Memória do terreno
                  </p>

                  <p className="mt-2 text-sm font-medium text-zinc-800">
                    Valor do terreno = Área do terreno × Valor unitário de referência
                  </p>

                  <p className="mt-1 text-sm text-zinc-600">
                    {formatarNumero(
                      areaTerrenoEvolutivo,
                    )}{" "}
                    m² ×{" "}
                    {formatarMoeda(
                      valorUnitarioTerrenoEvolutivo,
                    )}
                    /m² ={" "}
                    {formatarMoeda(
                      valorTerrenoEvolutivo,
                    )}
                  </p>
                </div>
              ) : null}
            </section>

            <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold text-zinc-900">
                Benfeitorias
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                Quantificação do custo da construção e aplicação da depreciação.
              </p>

              <dl className="mt-3">
                <LinhaInformacao
                  titulo="Área construída adotada"
                  valor={
                    areaConstruidaEvolutivo !==
                    null
                      ? `${formatarNumero(
                          areaConstruidaEvolutivo,
                        )} m²`
                      : "Não informada"
                  }
                />

                <LinhaInformacao
                  titulo="Custo unitário da construção"
                  valor={
                    custoUnitarioEvolutivo !==
                    null
                      ? `${formatarMoeda(
                          custoUnitarioEvolutivo,
                        )}/m²`
                      : "Não informado"
                  }
                />

                <LinhaInformacao
                  titulo="Custo de reprodução"
                  valor={formatarMoeda(
                    custoReproducaoEvolutivo,
                  )}
                />

                <LinhaInformacao
                  titulo="Fator de depreciação"
                  valor={
                    fatorDepreciacaoEvolutivo !==
                    null
                      ? `${formatarNumero(
                          fatorDepreciacaoEvolutivo,
                          4,
                        )}${
                          percentualDepreciacaoEvolutivo !==
                          null
                            ? ` — depreciação de ${formatarNumero(
                                percentualDepreciacaoEvolutivo,
                              )}%`
                            : ""
                        }`
                      : "Não informado"
                  }
                />

                <LinhaInformacao
                  titulo="Valor das benfeitorias"
                  valor={formatarMoeda(
                    valorBenfeitoriasEvolutivo,
                  )}
                />
              </dl>

              {existeDivergenciaAreaEvolutivo &&
              calculoEvolutivo
                ?.justificativaAreaAdotada ? (
                <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                    Justificativa técnica da área construída adotada
                  </p>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-amber-950">
                    {
                      calculoEvolutivo
                        .justificativaAreaAdotada
                    }
                  </p>
                </div>
              ) : null}
            </section>
          </div>

          <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-zinc-900">
              Método Evolutivo
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
              Memória técnica da composição do valor do imóvel.
            </p>

            <dl className="mt-3">
              <LinhaInformacao
                titulo="Valor do terreno"
                valor={formatarMoeda(
                  valorTerrenoEvolutivo,
                )}
              />

              <LinhaInformacao
                titulo="Valor das benfeitorias"
                valor={formatarMoeda(
                  valorBenfeitoriasEvolutivo,
                )}
              />

              <LinhaInformacao
                titulo="Subtotal"
                valor={formatarMoeda(
                  subtotalEvolutivo,
                )}
              />

              <LinhaInformacao
                titulo="Fator de comercialização"
                valor={
                  fatorComercializacaoEvolutivo !==
                  null
                    ? formatarNumero(
                        fatorComercializacaoEvolutivo,
                        4,
                      )
                    : "Não informado"
                }
              />

              <LinhaInformacao
                titulo="Valor calculado"
                valor={formatarMoeda(
                  valorCalculadoEvolutivo,
                )}
              />

              <LinhaInformacao
                titulo="Valor adotado"
                valor={formatarMoeda(
                  valorAdotadoEvolutivo,
                )}
              />
            </dl>

            {custoReproducaoEvolutivo !==
              null &&
            valorBenfeitoriasEvolutivo !==
              null &&
            subtotalEvolutivo !==
              null &&
            valorCalculadoEvolutivo !==
              null ? (
              <div className="mt-5 rounded-lg bg-zinc-100 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Memória de cálculo
                </p>

                <p className="mt-3 text-sm font-medium text-zinc-800">
                  1. Valor do terreno
                </p>

                <p className="mt-1 text-sm text-zinc-600">
                  {formatarNumero(
                    areaTerrenoEvolutivo,
                  )}{" "}
                  m² ×{" "}
                  {formatarMoeda(
                    valorUnitarioTerrenoEvolutivo,
                  )}
                  /m² ={" "}
                  {formatarMoeda(
                    valorTerrenoEvolutivo,
                  )}
                </p>

                <p className="mt-4 text-sm font-medium text-zinc-800">
                  2. Custo de reprodução
                </p>

                <p className="mt-1 text-sm text-zinc-600">
                  {formatarNumero(
                    areaConstruidaEvolutivo,
                  )}{" "}
                  m² ×{" "}
                  {formatarMoeda(
                    custoUnitarioEvolutivo,
                  )}
                  /m² ={" "}
                  {formatarMoeda(
                    custoReproducaoEvolutivo,
                  )}
                </p>

                <p className="mt-4 text-sm font-medium text-zinc-800">
                  3. Valor das benfeitorias
                </p>

                <p className="mt-1 text-sm text-zinc-600">
                  {formatarMoeda(
                    custoReproducaoEvolutivo,
                  )}{" "}
                  ×{" "}
                  {formatarNumero(
                    fatorDepreciacaoEvolutivo,
                    4,
                  )}{" "}
                  ={" "}
                  {formatarMoeda(
                    valorBenfeitoriasEvolutivo,
                  )}
                </p>

                <p className="mt-4 text-sm font-medium text-zinc-800">
                  4. Terreno + benfeitorias
                </p>

                <p className="mt-1 text-sm text-zinc-600">
                  {formatarMoeda(
                    valorTerrenoEvolutivo,
                  )}{" "}
                  +{" "}
                  {formatarMoeda(
                    valorBenfeitoriasEvolutivo,
                  )}{" "}
                  ={" "}
                  {formatarMoeda(
                    subtotalEvolutivo,
                  )}
                </p>

                <p className="mt-4 text-sm font-medium text-zinc-800">
                  5. Valor do imóvel pelo Método Evolutivo
                </p>

                <p className="mt-1 text-sm text-zinc-600">
                  {formatarMoeda(
                    subtotalEvolutivo,
                  )}{" "}
                  ×{" "}
                  {formatarNumero(
                    fatorComercializacaoEvolutivo,
                    4,
                  )}{" "}
                  ={" "}
                  {formatarMoeda(
                    valorCalculadoEvolutivo,
                  )}
                </p>
              </div>
            ) : null}

            {calculoEvolutivo
              ?.observacoes ? (
              <div className="mt-5 rounded-lg border border-zinc-200 bg-zinc-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Observações técnicas
                </p>

                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-700">
                  {
                    calculoEvolutivo
                      .observacoes
                  }
                </p>
              </div>
            ) : null}
          </section>

          <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-zinc-900">
              Conclusão técnica
            </h2>

            {valorAdotadoEvolutivo !==
            null ? (
              <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 p-5">
                <p className="leading-7 text-zinc-700">
                  Considerando o valor do terreno fundamentado pela Pesquisa de Mercado, o valor das benfeitorias depreciadas e o fator de comercialização adotado, o valor do imóvel determinado pelo Método Evolutivo corresponde a{" "}
                  <strong>
                    {formatarMoeda(
                      valorAdotadoEvolutivo,
                    )}
                  </strong>
                  .
                </p>
              </div>
            ) : (
              <div className="mt-4 rounded-lg border border-dashed border-zinc-300 p-5">
                <p className="text-sm text-zinc-500">
                  Preencha e salve o cálculo do Método Evolutivo para gerar a conclusão.
                </p>
              </div>
            )}
          </section>
        </div>
      </main>
    );
  }

  /*
   * =========================================================
   * RESULTADO — QUANTIFICAÇÃO DO CUSTO
   * =========================================================
   */

  if (metodoQuantificacaoCusto) {
    const percentualDepreciacao =
      fatorDepreciacaoQuantificacao !==
      null
        ? (
            1 -
            fatorDepreciacaoQuantificacao
          ) *
          100
        : null;

    return (
      <main className="min-h-screen bg-zinc-50">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-zinc-500">
                <Link
                  href="/avaliacoes"
                  className="transition hover:text-zinc-900"
                >
                  Avaliações
                </Link>

                <span>/</span>

                <Link
                  href={`/avaliacoes/${id}`}
                  className="transition hover:text-zinc-900"
                >
                  {avaliacao.codigo}
                </Link>

                <span>/</span>

                <span>
                  Resultado
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
                Resultado da avaliação
              </h1>

              <p className="mt-1 text-sm text-zinc-500">
                {avaliacao.titulo}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={`/avaliacoes/${id}/editar`}
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-100"
              >
                Editar cálculo
              </Link>

              <Link
                href={`/avaliacoes/${id}/laudo`}
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-100"
              >
                Visualizar laudo
              </Link>

              <BaixarLaudoPdfButton
                avaliacaoId={id}
              />

              <Link
                href={`/avaliacoes/${id}`}
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-100"
              >
                Voltar à avaliação
              </Link>

              {calculoDisponivel ? (
                <form
                  action={salvarResultadoAvaliacao.bind(
                    null,
                    id,
                  )}
                >
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
                  >
                    Consolidar resultado
                  </button>
                </form>
              ) : null}
            </div>
          </header>

          {!calculoQuantificacao ? (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
              <h2 className="font-semibold text-amber-900">
                Cálculo ainda não preenchido
              </h2>

              <p className="mt-1 text-sm text-amber-800">
                Abra a edição da avaliação e preencha os dados do Método da Quantificação do Custo.
              </p>
            </div>
          ) : null}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <CardIndicador
              titulo="Área construída"
              valor={
                areaConstruidaQuantificacao !==
                null
                  ? `${formatarNumero(
                      areaConstruidaQuantificacao,
                    )} m²`
                  : "Não informada"
              }
              descricao="Área considerada no cálculo"
            />

            <CardIndicador
              titulo="Custo unitário"
              valor={
                custoUnitarioQuantificacao !==
                null
                  ? `${formatarMoeda(
                      custoUnitarioQuantificacao,
                    )}/m²`
                  : "Não informado"
              }
              descricao="Custo unitário de reprodução"
            />

            <CardIndicador
              titulo="Custo de reprodução"
              valor={formatarMoeda(
                custoReproducaoQuantificacao,
              )}
              descricao="Área construída × custo unitário"
            />

            <CardIndicador
              titulo="Valor adotado"
              valor={formatarMoeda(
                valorAdotadoQuantificacao,
              )}
              descricao="Valor das benfeitorias"
            />
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold text-zinc-900">
                Dados da avaliação
              </h2>

              <dl className="mt-3">
                <LinhaInformacao
                  titulo="Código"
                  valor={avaliacao.codigo}
                />

                <LinhaInformacao
                  titulo="Cliente"
                  valor={
                    avaliacao.cliente?.nome ??
                    "Não vinculado"
                  }
                />

                <LinhaInformacao
                  titulo="Finalidade"
                  valor={
                    avaliacao.finalidade
                  }
                />

                <LinhaInformacao
                  titulo="Status"
                  valor={
                    avaliacao.status
                  }
                />

                <LinhaInformacao
                  titulo="Data de referência"
                  valor={formatarData(
                    avaliacao.dataReferencia,
                  )}
                />

                <LinhaInformacao
                  titulo="Método"
                  valor={
                    avaliacao.metodoAvaliacao ??
                    "Método da Quantificação do Custo"
                  }
                />

                <LinhaInformacao
                  titulo="Responsável técnico"
                  valor={
                    avaliacao.responsavelTecnico ??
                    "Não informado"
                  }
                />

                <LinhaInformacao
                  titulo="Registro profissional"
                  valor={
                    avaliacao.registroProfissional ??
                    "Não informado"
                  }
                />
              </dl>
            </section>

            <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold text-zinc-900">
                Imóvel avaliando
              </h2>

              <dl className="mt-3">
                <LinhaInformacao
                  titulo="Imóvel"
                  valor={
                    avaliacao.imovel?.titulo ??
                    "Não vinculado"
                  }
                />

                <LinhaInformacao
                  titulo="Código"
                  valor={
                    avaliacao.imovel?.codigo ??
                    "Não informado"
                  }
                />

                <LinhaInformacao
                  titulo="Tipologia"
                  valor={
                    avaliacao.imovel?.tipo ??
                    "Não informada"
                  }
                />

                <LinhaInformacao
                  titulo="Endereço"
                  valor={endereco}
                />

                <LinhaInformacao
                  titulo="Área construída cadastrada"
                  valor={
                    avaliacao.imovel
                      ? `${formatarNumero(
                          converterNumero(
                            avaliacao.imovel
                              .areaConstruida,
                          ),
                        )} m²`
                      : "Não informada"
                  }
                />

                <LinhaInformacao
                  titulo="Área utilizada no cálculo"
                  valor={
                    areaConstruidaQuantificacao !==
                    null
                      ? `${formatarNumero(
                          areaConstruidaQuantificacao,
                        )} m²`
                      : "Não informada"
                  }
                />
              </dl>
            </section>
          </div>

          <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-zinc-900">
              Quantificação do Custo
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
              Memória técnica do valor das benfeitorias.
            </p>

            <dl className="mt-3">
              <LinhaInformacao
                titulo="Área construída"
                valor={
                  areaConstruidaQuantificacao !==
                  null
                    ? `${formatarNumero(
                        areaConstruidaQuantificacao,
                      )} m²`
                    : "Não informada"
                }
              />

              <LinhaInformacao
                titulo="Custo unitário de reprodução"
                valor={
                  custoUnitarioQuantificacao !==
                  null
                    ? `${formatarMoeda(
                        custoUnitarioQuantificacao,
                      )}/m²`
                    : "Não informado"
                }
              />

              <LinhaInformacao
                titulo="Custo de reprodução"
                valor={formatarMoeda(
                  custoReproducaoQuantificacao,
                )}
              />

              <LinhaInformacao
                titulo="Fator de depreciação"
                valor={
                  fatorDepreciacaoQuantificacao !==
                  null
                    ? `${formatarNumero(
                        fatorDepreciacaoQuantificacao,
                        4,
                      )}${
                        percentualDepreciacao !==
                        null
                          ? ` — depreciação de ${formatarNumero(
                              percentualDepreciacao,
                            )}%`
                          : ""
                      }`
                    : "Não informado"
                }
              />

              <LinhaInformacao
                titulo="Valor calculado das benfeitorias"
                valor={formatarMoeda(
                  valorCalculadoQuantificacao,
                )}
              />

              <LinhaInformacao
                titulo="Valor adotado"
                valor={formatarMoeda(
                  valorAdotadoQuantificacao,
                )}
              />

              <LinhaInformacao
                titulo="Fonte do custo unitário"
                valor={
                  calculoQuantificacao
                    ?.fonteCusto ??
                  "Não informada"
                }
              />

              {existeDivergenciaArea ? (
                <LinhaInformacao
                  titulo="Área construída cadastrada"
                  valor={
                    areaConstruidaCadastrada !==
                    null
                      ? `${formatarNumero(
                          areaConstruidaCadastrada,
                        )} m²`
                      : "Não informada"
                  }
                />
              ) : null}

              {existeDivergenciaArea ? (
                <LinhaInformacao
                  titulo="Área adotada no cálculo"
                  valor={
                    areaConstruidaQuantificacao !==
                    null
                      ? `${formatarNumero(
                          areaConstruidaQuantificacao,
                        )} m²`
                      : "Não informada"
                  }
                />
              ) : null}
            </dl>

            {existeDivergenciaArea &&
            calculoQuantificacao
              ?.justificativaAreaAdotada ? (
              <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                  Justificativa técnica da área adotada
                </p>

                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-amber-950">
                  {
                    calculoQuantificacao
                      .justificativaAreaAdotada
                  }
                </p>
              </div>
            ) : null}

            {custoReproducaoQuantificacao !==
              null &&
            valorCalculadoQuantificacao !==
              null ? (
              <div className="mt-5 rounded-lg bg-zinc-100 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Memória de cálculo
                </p>

                <p className="mt-2 text-sm font-medium text-zinc-800">
                  Custo de reprodução = Área construída × Custo unitário
                </p>

                <p className="mt-1 text-sm text-zinc-600">
                  {formatarNumero(
                    areaConstruidaQuantificacao,
                  )}{" "}
                  m² ×{" "}
                  {formatarMoeda(
                    custoUnitarioQuantificacao,
                  )}
                  /m² ={" "}
                  {formatarMoeda(
                    custoReproducaoQuantificacao,
                  )}
                </p>

                <p className="mt-4 text-sm font-medium text-zinc-800">
                  Valor das benfeitorias = Custo de reprodução × Fator de depreciação
                </p>

                <p className="mt-1 text-sm text-zinc-600">
                  {formatarMoeda(
                    custoReproducaoQuantificacao,
                  )}{" "}
                  ×{" "}
                  {formatarNumero(
                    fatorDepreciacaoQuantificacao,
                    4,
                  )}{" "}
                  ={" "}
                  {formatarMoeda(
                    valorCalculadoQuantificacao,
                  )}
                </p>
              </div>
            ) : null}

            {calculoQuantificacao
              ?.observacoes ? (
              <div className="mt-5 rounded-lg border border-zinc-200 bg-zinc-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Observações técnicas
                </p>

                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-700">
                  {
                    calculoQuantificacao
                      .observacoes
                  }
                </p>
              </div>
            ) : null}
          </section>

          <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-zinc-900">
              Conclusão técnica
            </h2>

            {valorAdotadoQuantificacao !==
            null ? (
              <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 p-5">
                <p className="leading-7 text-zinc-700">
                  Considerando a área construída, o custo unitário de reprodução e o fator de depreciação adotados, o valor das benfeitorias determinado pelo Método da Quantificação do Custo corresponde a{" "}
                  <strong>
                    {formatarMoeda(
                      valorAdotadoQuantificacao,
                    )}
                  </strong>
                  .
                </p>
              </div>
            ) : (
              <div className="mt-4 rounded-lg border border-dashed border-zinc-300 p-5">
                <p className="text-sm text-zinc-500">
                  Preencha e salve o cálculo da Quantificação do Custo para gerar a conclusão.
                </p>
              </div>
            )}
          </section>
        </div>
      </main>
    );
  }

  /*
   * =========================================================
   * CLASSIFICAÇÃO TÉCNICA — TRATAMENTO POR FATORES
   * =========================================================
   *
   * A classificação usa somente as amostras efetivamente
   * aceitas após o saneamento estatístico. Requisitos que o
   * sistema ainda não consegue comprovar são mantidos como
   * não comprovados, sem presunção automática.
   */

  const idsAmostrasAceitas = new Set(
    resultado?.analise.amostrasAceitas.map(
      (amostra) => amostra.id,
    ) ?? [],
  );

  const amostrasAceitasCompletas =
    pesquisa?.amostras.filter((amostra) =>
      idsAmostrasAceitas.has(amostra.id),
    ) ?? [];

  const codigosFatoresUtilizados = new Set(
    amostrasAceitasCompletas.flatMap((amostra) =>
      amostra.fatoresHomogeneizacao.map(
        (fator) => fator.codigo,
      ),
    ),
  );

  function possuiCaracterizacaoFator(codigo: string) {
    const imovel = avaliacao?.imovel;

    if (!imovel) {
      return false;
    }

    switch (codigo) {
      case "LOCALIZACAO":
        return Boolean(
          imovel.logradouro?.trim() &&
            imovel.bairro?.trim() &&
            imovel.cidade?.trim() &&
            imovel.estado?.trim(),
        );

      case "AREA":
        return area.valor > 0;

      case "QUARTOS":
        return imovel.quartos !== null;

      case "SUITES":
        return imovel.suites !== null;

      case "BANHEIROS":
        return imovel.banheiros !== null;

      case "VAGAS":
        return imovel.vagas !== null;

      case "PADRAO_CONSTRUTIVO":
        return Boolean(
          imovel.padraoConstrutivo?.trim(),
        );

      case "CONSERVACAO":
        return Boolean(
          imovel.conservacao?.trim(),
        );

      default:
        return false;
    }
  }

  const fatoresUtilizados = Array.from(
    codigosFatoresUtilizados,
  );

  const caracterizacaoCompletaFatoresUtilizados =
    fatoresUtilizados.length > 0 &&
    fatoresUtilizados.every(
      possuiCaracterizacaoFator,
    );

  const fatoresSemComprovacaoNoAvaliando =
    fatoresUtilizados.filter(
      (codigo) =>
        !possuiCaracterizacaoFator(codigo),
    );

  const amostrasParaClassificacao =
    amostrasAceitasCompletas.map((amostra) => ({
      id: amostra.id,
      fonte: amostra.fonte,
      dataColeta: amostra.dataColeta,
      endereco: amostra.endereco,
      bairro: amostra.bairro,
      cidade: amostra.cidade,
      estado: amostra.estado,
      tipoImovel: amostra.tipoImovel,
      quartos: amostra.quartos,
      suites: amostra.suites,
      banheiros: amostra.banheiros,
      vagas: amostra.vagas,
      area: converterNumero(amostra.area),
      valorOferta: converterNumero(
        amostra.valorOferta,
      ),
      valorMetroQuadrado: converterNumero(
        amostra.valorMetroQuadrado,
      ),
      fatorOferta: converterNumero(
        amostra.fatorOferta,
      ),
      valorHomogeneizado: converterNumero(
        amostra.valorHomogeneizado,
      ),
      link: amostra.link,
      telefoneContato: amostra.telefoneContato,
      observacoes: amostra.observacoes,
      fatoresHomogeneizacao:
        amostra.fatoresHomogeneizacao.map(
          (fator) => ({
            codigo: fator.codigo,
            valor: converterNumero(fator.valor),
            observacoes: fator.observacoes,
          }),
        ),
    }));

  const enderecosFontesCompletos =
    amostrasAceitasCompletas.length > 0 &&
    amostrasAceitasCompletas.every(
      (amostra) =>
        Boolean(
          amostra.fonte?.trim() &&
            amostra.endereco?.trim() &&
            amostra.bairro?.trim() &&
            amostra.cidade?.trim() &&
            amostra.estado?.trim(),
        ),
    );

  const valorAdotadoCoincideEstimativaCentral =
    resultado?.valorFinal !== null &&
    resultado?.valorFinal !== undefined &&
    resultado?.valorCalculado !== null &&
    resultado?.valorCalculado !== undefined
      ? Math.abs(
          resultado.valorFinal -
            resultado.valorCalculado,
        ) < 0.005
      : false;

  const arredondamentoAdotado =
    resultado?.valorFinal !== null &&
    resultado?.valorFinal !== undefined &&
    resultado?.valorCalculado !== null &&
    resultado?.valorCalculado !== undefined
      ? Math.abs(
          resultado.valorFinal -
            resultado.valorCalculado,
        ) >= 0.005
      : false;

  const fundamentacao =
    resultado && !resultado.analise.necessitaNovaColeta && amostrasParaClassificacao.length > 0
      ? classificarFundamentacaoFatores({
          amostras: amostrasParaClassificacao,
          caracterizacaoCompletaTodosFatores: false,
          caracterizacaoCompletaFatoresUtilizados,
          possuiFotosTodasAmostras: false,
          laudoCompleto: false,
          enderecosFontesCompletos,
          valorAdotadoCoincideEstimativaCentral,
        })
      : null;

  const precisao = resultado && !resultado.analise.necessitaNovaColeta
    ? classificarPrecisao({
        valores:
          resultado.analise.amostrasAceitas.map(
            (amostra) => amostra.valor,
          ),
      })
    : null;

  /*
   * =========================================================
   * RESULTADO — MÉTODOS BASEADOS DIRETAMENTE NA PESQUISA
   * =========================================================
   */

  return (
    <main className="min-h-screen bg-zinc-50">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-zinc-500">
              <Link
                href="/avaliacoes"
                className="transition hover:text-zinc-900"
              >
                Avaliações
              </Link>

              <span>/</span>

              <Link
                href={`/avaliacoes/${id}`}
                className="transition hover:text-zinc-900"
              >
                {avaliacao.codigo}
              </Link>

              <span>/</span>

              <span>
                Resultado
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
              Resultado da avaliação
            </h1>

            <p className="mt-1 text-sm text-zinc-500">
              {avaliacao.titulo}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={`/avaliacoes/${id}/laudo`}
              className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-100"
            >
              Visualizar laudo
            </Link>

            <BaixarLaudoPdfButton
              avaliacaoId={id}
            />

            <Link
              href={`/avaliacoes/${id}`}
              className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-100"
            >
              Voltar à avaliação
            </Link>

            {pesquisa ? (
              <Link
                href={`/avaliacoes/${id}/pesquisas/${pesquisa.id}`}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-700"
              >
                Abrir pesquisa principal
              </Link>
            ) : (
              <Link
                href={`/avaliacoes/${id}/pesquisas/nova`}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-700"
              >
                Criar pesquisa
              </Link>
            )}

            {calculoDisponivel ? (
              <form
                action={salvarResultadoAvaliacao.bind(
                  null,
                  id,
                )}
              >
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
                >
                  Concluir avaliação de mercado
                </button>
              </form>
            ) : null}
          </div>
        </header>

        {!avaliacao.imovel ? (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
            <h2 className="font-semibold text-amber-900">
              Imóvel não vinculado
            </h2>

            <p className="mt-1 text-sm text-amber-800">
              Vincule um imóvel à avaliação para determinar a área avalianda.
            </p>
          </div>
        ) : null}

        {!pesquisa ? (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
            <h2 className="font-semibold text-amber-900">
              Pesquisa principal não definida
            </h2>

            <p className="mt-1 text-sm text-amber-800">
              Cadastre uma pesquisa de mercado ou defina uma pesquisa existente como principal.
            </p>
          </div>
        ) : null}

        {resultado &&
        !resultado.determinacao
          .calculado ? (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5">
            <h2 className="font-semibold text-red-900">
              {resultado.analise.necessitaNovaColeta ? "Nova coleta necessária" : "Não foi possível calcular o valor"}
            </h2>

            <p className="mt-1 text-sm text-red-800">
              {resultado.determinacao
                .motivoNaoCalculado ??
                "Verifique os dados da avaliação e da pesquisa de mercado."}
            </p>
          </div>
        ) : null}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <CardIndicador
            titulo="Área avalianda"
            valor={`${formatarNumero(
              area.valor,
            )} m²`}
            descricao={
              area.descricao
            }
          />

          <CardIndicador
            titulo="Valor unitário adotado"
            valor={
              resultado
                ?.valorUnitarioAdotado
                ? `${formatarMoeda(
                    resultado
                      .valorUnitarioAdotado,
                  )}/m²`
                : "Não calculado"
            }
            descricao="Após tratamento matemático (±20%)"
          />

          <CardIndicador
            titulo="Valor final"
            valor={formatarMoeda(
              resultado?.valorFinal,
            )}
            descricao={
              calculoDisponivel
                ? arredondamentoAdotado
                  ? "Valor comercialmente arredondado"
                  : "Valor matematicamente calculado"
                : "Aguardando dados válidos"
            }
          />

          <CardIndicador
            titulo="Coeficiente de variação"
            valor={formatarPercentual(
              resultado
                ?.coeficienteVariacao,
            )}
            descricao="Dispersão das amostras aceitas"
          />
        </section>

        <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-zinc-900">
                Classificação técnica
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                Enquadramento automático com base nos requisitos que o PERITUS consegue comprovar pelos dados estruturados da avaliação.
              </p>
            </div>

            <span className="w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              Classificação provisória
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
              <p className="text-sm font-medium text-zinc-500">
                Grau de Fundamentação
              </p>
              <p className="mt-2 text-2xl font-bold text-zinc-900">
                {fundamentacao?.grau ??
                  "Não classificado"}
              </p>
              <p className="mt-1 text-sm text-zinc-600">
                {fundamentacao
                  ? `${fundamentacao.pontuacaoTotal} pontos`
                  : "Aguardando dados suficientes"}
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
              <p className="text-sm font-medium text-zinc-500">
                Grau de Precisão
              </p>
              <p className="mt-2 text-2xl font-bold text-zinc-900">
                {precisao?.grau ??
                  "Não classificado"}
              </p>
              <p className="mt-1 text-sm text-zinc-600">
                {precisao?.amplitudePercentual !==
                null &&
                precisao?.amplitudePercentual !==
                  undefined
                  ? `Amplitude do intervalo de confiança: ${formatarPercentual(precisao.amplitudePercentual)}`
                  : precisao?.justificativa ??
                    "Aguardando dados suficientes"}
              </p>
            </div>
          </div>

          {fundamentacao ? (
            <div className="mt-5 overflow-x-auto">
              <table className="min-w-full divide-y divide-zinc-200">
                <thead>
                  <tr>
                    <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Critério
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Enquadramento
                    </th>
                    <th className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Pontos
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {fundamentacao.criterios.map(
                    (criterio) => (
                      <tr key={criterio.codigo}>
                        <td className="px-3 py-3 text-sm text-zinc-800">
                          <p className="font-medium">
                            {criterio.nome}
                          </p>
                          <p className="mt-1 text-xs leading-5 text-zinc-500">
                            {criterio.justificativa}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-sm font-semibold text-zinc-800">
                          {criterio.grau ??
                            "Não atendido"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right text-sm font-semibold text-zinc-800">
                          {criterio.pontos}
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          ) : null}

          {fatoresSemComprovacaoNoAvaliando.length >
          0 ? (
            <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-900">
                Características ainda não comprovadas automaticamente no imóvel avaliando
              </p>
              <p className="mt-1 text-sm leading-6 text-amber-800">
                {fatoresSemComprovacaoNoAvaliando.join(
                  ", ",
                )}
              </p>
            </div>
          ) : null}

          {fundamentacao?.observacoes.length ? (
            <div className="mt-5 rounded-lg border border-zinc-200 bg-zinc-50 p-4">
              <p className="text-sm font-semibold text-zinc-800">
                Observações do enquadramento
              </p>
              <ul className="mt-2 space-y-1 text-sm leading-6 text-zinc-600">
                {fundamentacao.observacoes.map(
                  (observacao) => (
                    <li key={observacao}>
                      • {observacao}
                    </li>
                  ),
                )}
              </ul>
            </div>
          ) : null}
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-zinc-900">
              Dados da avaliação
            </h2>

            <dl className="mt-3">
              <LinhaInformacao
                titulo="Código"
                valor={
                  avaliacao.codigo
                }
              />

              <LinhaInformacao
                titulo="Cliente"
                valor={
                  avaliacao.cliente
                    ?.nome ??
                  "Não vinculado"
                }
              />

              <LinhaInformacao
                titulo="Finalidade"
                valor={
                  avaliacao.finalidade
                }
              />

              <LinhaInformacao
                titulo="Status"
                valor={
                  avaliacao.status
                }
              />

              <LinhaInformacao
                titulo="Data de referência"
                valor={formatarData(
                  avaliacao.dataReferencia,
                )}
              />

              <LinhaInformacao
                titulo="Método"
                valor={
                  avaliacao.metodoAvaliacao ??
                  "Método comparativo direto de dados de mercado"
                }
              />

              <LinhaInformacao
                titulo="Responsável técnico"
                valor={
                  avaliacao.responsavelTecnico ??
                  "Não informado"
                }
              />

              <LinhaInformacao
                titulo="Registro profissional"
                valor={
                  avaliacao.registroProfissional ??
                  "Não informado"
                }
              />
            </dl>
          </section>

          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-zinc-900">
              Imóvel avaliando
            </h2>

            <dl className="mt-3">
              <LinhaInformacao
                titulo="Imóvel"
                valor={
                  avaliacao.imovel
                    ?.titulo ??
                  "Não vinculado"
                }
              />

              <LinhaInformacao
                titulo="Código"
                valor={
                  avaliacao.imovel
                    ?.codigo ??
                  "Não informado"
                }
              />

              <LinhaInformacao
                titulo="Tipologia"
                valor={
                  avaliacao.imovel
                    ?.tipo ??
                  "Não informada"
                }
              />

              <LinhaInformacao
                titulo="Endereço"
                valor={endereco}
              />

              <LinhaInformacao
                titulo="Área do terreno"
                valor={
                  avaliacao.imovel
                    ? `${formatarNumero(
                        converterNumero(
                          avaliacao.imovel
                            .areaTerreno,
                        ),
                      )} m²`
                    : "Não informada"
                }
              />

              <LinhaInformacao
                titulo="Área construída"
                valor={
                  avaliacao.imovel
                    ? `${formatarNumero(
                        converterNumero(
                          avaliacao.imovel
                            .areaConstruida,
                        ),
                      )} m²`
                    : "Não informada"
                }
              />

              <LinhaInformacao
                titulo="Área privativa"
                valor={
                  avaliacao.imovel
                    ? `${formatarNumero(
                        converterNumero(
                          avaliacao.imovel
                            .areaPrivativa,
                        ),
                      )} m²`
                    : "Não informada"
                }
              />

              <LinhaInformacao
                titulo="Área utilizada no cálculo"
                valor={`${formatarNumero(
                  area.valor,
                )} m²`}
              />
            </dl>
          </section>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-zinc-900">
                  Pesquisa de mercado
                </h2>

                <p className="mt-1 text-sm text-zinc-500">
                  Pesquisa oficial utilizada no cálculo.
                </p>
              </div>

              {pesquisa ? (
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                  Principal
                </span>
              ) : null}
            </div>

            <dl className="mt-3">
              <LinhaInformacao
                titulo="Pesquisa"
                valor={
                  pesquisa?.titulo ??
                  "Não definida"
                }
              />

              <LinhaInformacao
                titulo="Código"
                valor={
                  pesquisa?.codigo ??
                  "Não informado"
                }
              />

              <LinhaInformacao
                titulo="Data da pesquisa"
                valor={formatarData(
                  pesquisa
                    ?.dataPesquisa,
                )}
              />

              <LinhaInformacao
                titulo="Região"
                valor={
                  [
                    pesquisa
                      ?.bairroRegiao,

                    pesquisa
                      ?.cidade,

                    pesquisa
                      ?.estado,
                  ]
                    .filter(
                      Boolean,
                    )
                    .join(", ") ||
                  "Não informada"
                }
              />

              <LinhaInformacao
                titulo="Amostras cadastradas"
                valor={
                  pesquisa?.amostras
                    .length ??
                  0
                }
              />

              <LinhaInformacao
                titulo="Amostras válidas"
                valor={
                  resultado
                    ?.quantidadeAmostras ??
                  0
                }
              />

              <LinhaInformacao
                titulo="Amostras aceitas"
                valor={
                  resultado
                    ?.quantidadeAceitas ??
                  0
                }
              />

              <LinhaInformacao
                titulo="Amostras excluídas"
                valor={
                  resultado
                    ?.quantidadeExcluidas ??
                  0
                }
              />

              <LinhaInformacao
                titulo="Amostras ignoradas"
                valor={
                  resultado
                    ?.quantidadeIgnoradas ??
                  0
                }
              />

              <LinhaInformacao
                titulo="Média aritmética inicial"
                valor={
                  resultado?.analise
                    .saneamento
                    .mediaInicial != null
                    ? `${formatarMoeda(
                        resultado?.analise
                          .saneamento
                          .mediaInicial ?? 0,
                      )}/m²`
                    : "Não calculada"
                }
              />

              <LinhaInformacao
                titulo="Limite inferior (-20%)"
                valor={
                  resultado?.analise
                    .saneamento
                    .limiteInferior != null
                    ? `${formatarMoeda(
                        resultado?.analise
                          .saneamento
                          .limiteInferior ?? 0,
                      )}/m²`
                    : "Não calculado"
                }
              />

              <LinhaInformacao
                titulo="Limite superior (+20%)"
                valor={
                  resultado?.analise
                    .saneamento
                    .limiteSuperior != null
                    ? `${formatarMoeda(
                        resultado?.analise
                          .saneamento
                          .limiteSuperior ?? 0,
                      )}/m²`
                    : "Não calculado"
                }
              />

              <LinhaInformacao
                titulo="Média final"
                valor={
                  resultado?.analise
                    .saneamento
                    .mediaFinal != null
                    ? `${formatarMoeda(
                        resultado?.analise
                          .saneamento
                          .mediaFinal ?? 0,
                      )}/m²`
                    : "Não calculada"
                }
              />

              <LinhaInformacao
                titulo="Tratamento por intervalo de ±20%"
                valor={
                  resultado
                    ?.houveSaneamento
                    ? "Aplicado, com exclusões"
                    : "Todas as amostras permaneceram na faixa"
                }
              />
            </dl>
          </section>

          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-zinc-900">
              Determinação do valor
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
              Memória de cálculo do valor de mercado.
            </p>

            <dl className="mt-3">
              <LinhaInformacao
                titulo="Área avalianda"
                valor={`${formatarNumero(
                  resultado
                    ?.areaAvalianda ??
                    area.valor,
                )} m²`}
              />

              <LinhaInformacao
                titulo="Valor unitário"
                valor={
                  resultado
                    ?.valorUnitarioAdotado
                    ? `${formatarMoeda(
                        resultado
                          .valorUnitarioAdotado,
                      )}/m²`
                    : "Não calculado"
                }
              />

              <LinhaInformacao
                titulo="Valor calculado"
                valor={formatarMoeda(
                  resultado
                    ?.valorCalculado,
                )}
              />

              <LinhaInformacao
                titulo="Valor arredondado"
                valor={formatarMoeda(
                  resultado
                    ?.valorArredondado,
                )}
              />

              <LinhaInformacao
                titulo="Limite inferior"
                valor={formatarMoeda(
                  resultado
                    ?.limiteInferior,
                )}
              />

              <LinhaInformacao
                titulo="Limite superior"
                valor={formatarMoeda(
                  resultado
                    ?.limiteSuperior,
                )}
              />
            </dl>

            {resultado?.valorCalculado ? (
              <ArredondamentoValorForm
                avaliacaoId={avaliacao.id}
                valorCalculado={resultado.valorCalculado}
                valorAdotadoAtual={resultado.valorFinal}
                arredondamentoAtivoInicial={
                  arredondamentoAdotado
                }
                limitePercentual={
                  resultado.limiteArredondamentoPercentual
                }
              />
            ) : null}

            {resultado
              ?.determinacao
              .memoriaCalculo
              .expressao ? (
              <div className="mt-5 rounded-lg bg-zinc-100 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Memória de cálculo
                </p>

                <p className="mt-2 text-sm font-medium text-zinc-800">
                  {
                    resultado
                      .determinacao
                      .memoriaCalculo
                      .formula
                  }
                </p>

                <p className="mt-1 text-sm text-zinc-600">
                  {
                    resultado
                      .determinacao
                      .memoriaCalculo
                      .expressao
                  }
                </p>
              </div>
            ) : null}
          </section>
        </div>

        <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-zinc-900">
            Conclusão técnica
          </h2>

          {resultado
            ?.conclusaoTextual ? (
            <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 p-5">
              <p className="leading-7 text-zinc-700">
                {
                  resultado
                    .conclusaoTextual
                }
              </p>
            </div>
          ) : (
            <div className="mt-4 rounded-lg border border-dashed border-zinc-300 p-5">
              <p className="text-sm text-zinc-500">
                A conclusão será gerada automaticamente quando houver imóvel, área avalianda e pesquisa principal com amostras válidas.
              </p>
            </div>
          )}
        </section>

        {resultado
          ?.analise
          .amostrasExcluidas
          .length ? (
          <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-zinc-900">
              Amostras excluídas
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
              Elementos removidos por estarem fora do intervalo de ±20% em relação à média aritmética inicial.
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full divide-y divide-zinc-200">
                <thead>
                  <tr>
                    <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Identificador
                    </th>

                    <th className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Valor
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-zinc-100">
                  {resultado
                    .analise
                    .amostrasExcluidas
                    .map(
                      (
                        amostra,
                      ) => (
                        <tr
                          key={
                            amostra.id
                          }
                        >
                          <td className="px-3 py-3 text-sm font-medium text-zinc-800">
                            {
                              amostra.id
                            }
                          </td>

                          <td className="px-3 py-3 text-right text-sm text-zinc-700">
                            {formatarMoeda(
                              amostra.valor,
                            )}
                            /m²
                          </td>
                        </tr>
                      ),
                    )}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
