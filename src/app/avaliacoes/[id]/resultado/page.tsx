import Link from "next/link";
import { notFound } from "next/navigation";

import { BaixarLaudoPdfButton } from "@/components/avaliacoes/BaixarLaudoPdfButton";

import { salvarResultadoAvaliacao } from "@/actions/conclusaoAvaliacao";
import { obterPesquisaPrincipal } from "@/actions/pesquisaMercado";
import { prisma } from "@/lib/prisma";
import { concluirAvaliacao } from "@/lib/calculos/conclusaoAvaliacao";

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

  const resultado =
    pesquisa && avaliacao.imovel
      ? concluirAvaliacao({
          areaAvalianda: area.valor,

          amostras: pesquisa.amostras.map(
            (amostra) => ({
              id: amostra.id,
              valorHomogeneizado:
                amostra.valorHomogeneizado,
            }),
          ),
        })
      : null;

  const calculoDisponivel =
    resultado?.determinacao.calculado === true;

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

              <span>Resultado</span>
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
              Vincule um imóvel à avaliação para
              determinar a área avalianda.
            </p>
          </div>
        ) : null}

        {!pesquisa ? (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
            <h2 className="font-semibold text-amber-900">
              Pesquisa principal não definida
            </h2>

            <p className="mt-1 text-sm text-amber-800">
              Cadastre uma pesquisa de mercado ou
              defina uma pesquisa existente como
              principal.
            </p>
          </div>
        ) : null}

        {resultado &&
        !resultado.determinacao.calculado ? (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5">
            <h2 className="font-semibold text-red-900">
              Não foi possível calcular o valor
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
            descricao={area.descricao}
          />

          <CardIndicador
            titulo="Valor unitário adotado"
            valor={
              resultado?.valorUnitarioAdotado
                ? `${formatarMoeda(
                    resultado.valorUnitarioAdotado,
                  )}/m²`
                : "Não calculado"
            }
            descricao="Após tratamento estatístico"
          />

          <CardIndicador
            titulo="Valor final"
            valor={formatarMoeda(
              resultado?.valorFinal,
            )}
            descricao={
              calculoDisponivel
                ? "Valor comercialmente arredondado"
                : "Aguardando dados válidos"
            }
          />

          <CardIndicador
            titulo="Coeficiente de variação"
            valor={formatarPercentual(
              resultado?.coeficienteVariacao,
            )}
            descricao="Dispersão das amostras aceitas"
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
                valor={avaliacao.finalidade}
              />

              <LinhaInformacao
                titulo="Status"
                valor={avaliacao.status}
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
                  Pesquisa oficial utilizada no
                  cálculo.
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
                  pesquisa?.dataPesquisa,
                )}
              />

              <LinhaInformacao
                titulo="Região"
                valor={
                  [
                    pesquisa?.bairroRegiao,
                    pesquisa?.cidade,
                    pesquisa?.estado,
                  ]
                    .filter(Boolean)
                    .join(", ") ||
                  "Não informada"
                }
              />

              <LinhaInformacao
                titulo="Amostras cadastradas"
                valor={
                  pesquisa?.amostras.length ?? 0
                }
              />

              <LinhaInformacao
                titulo="Amostras válidas"
                valor={
                  resultado?.quantidadeAmostras ??
                  0
                }
              />

              <LinhaInformacao
                titulo="Amostras aceitas"
                valor={
                  resultado?.quantidadeAceitas ??
                  0
                }
              />

              <LinhaInformacao
                titulo="Amostras excluídas"
                valor={
                  resultado?.quantidadeExcluidas ??
                  0
                }
              />

              <LinhaInformacao
                titulo="Amostras ignoradas"
                valor={
                  resultado?.quantidadeIgnoradas ??
                  0
                }
              />

              <LinhaInformacao
                titulo="Saneamento por Chauvenet"
                valor={
                  resultado?.houveSaneamento
                    ? "Aplicado, com exclusões"
                    : "Sem exclusões"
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
                  resultado?.areaAvalianda ??
                    area.valor,
                )} m²`}
              />

              <LinhaInformacao
                titulo="Valor unitário"
                valor={
                  resultado?.valorUnitarioAdotado
                    ? `${formatarMoeda(
                        resultado.valorUnitarioAdotado,
                      )}/m²`
                    : "Não calculado"
                }
              />

              <LinhaInformacao
                titulo="Valor calculado"
                valor={formatarMoeda(
                  resultado?.valorCalculado,
                )}
              />

              <LinhaInformacao
                titulo="Valor arredondado"
                valor={formatarMoeda(
                  resultado?.valorArredondado,
                )}
              />

              <LinhaInformacao
                titulo="Limite inferior"
                valor={formatarMoeda(
                  resultado?.limiteInferior,
                )}
              />

              <LinhaInformacao
                titulo="Limite superior"
                valor={formatarMoeda(
                  resultado?.limiteSuperior,
                )}
              />
            </dl>

            {resultado?.determinacao.memoriaCalculo
              .expressao ? (
              <div className="mt-5 rounded-lg bg-zinc-100 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Memória de cálculo
                </p>

                <p className="mt-2 text-sm font-medium text-zinc-800">
                  {
                    resultado.determinacao
                      .memoriaCalculo.formula
                  }
                </p>

                <p className="mt-1 text-sm text-zinc-600">
                  {
                    resultado.determinacao
                      .memoriaCalculo.expressao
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

          {resultado?.conclusaoTextual ? (
            <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 p-5">
              <p className="leading-7 text-zinc-700">
                {resultado.conclusaoTextual}
              </p>
            </div>
          ) : (
            <div className="mt-4 rounded-lg border border-dashed border-zinc-300 p-5">
              <p className="text-sm text-zinc-500">
                A conclusão será gerada
                automaticamente quando houver imóvel,
                área avalianda e pesquisa principal
                com amostras válidas.
              </p>
            </div>
          )}
        </section>

        {resultado?.analise.amostrasExcluidas
          .length ? (
          <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-zinc-900">
              Amostras excluídas
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
              Elementos removidos durante o
              saneamento estatístico.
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
                  {resultado.analise.amostrasExcluidas.map(
                    (amostra) => (
                      <tr key={amostra.id}>
                        <td className="px-3 py-3 text-sm font-medium text-zinc-800">
                          {amostra.id}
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