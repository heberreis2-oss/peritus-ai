import { exigirSessaoPagina } from "@/lib/auth";
import PesquisaPrincipalButton from "@/components/pesquisas/PesquisaPrincipalButton";
import AppLayout from "@/components/AppLayout";
import ExcluirAmostraButton from "@/components/pesquisas/ExcluirAmostraButton";
import FinalizarPesquisaButton from "@/components/pesquisas/FinalizarPesquisaButtonTeste";
import { analisarPesquisaMercado } from "@/lib/avaliacoes/comparativo/analiseMercado";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

type PesquisaMercadoPageProps = {
  params: Promise<{
    id: string;
    pesquisaId: string;
  }>;
};

type ValorDecimal = {
  toString(): string;
};

type AmostraMercadoResumo = {
  valorHomogeneizado: ValorDecimal | null;
};

function normalizarMetodo(
  metodo: string | null | undefined,
) {
  return (metodo ?? "")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function formatarData(data: Date | null) {
  if (!data) {
    return "Não informada";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(data);
}

function formatarDecimal(
  valor: ValorDecimal | null,
  sufixo?: string,
) {
  if (valor === null) {
    return "Não informado";
  }

  const numero = Number(valor.toString());

  const texto = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numero);

  return sufixo ? `${texto} ${sufixo}` : texto;
}

function formatarNumero(
  valor: number | null,
  casasDecimais = 2,
) {
  if (valor === null) {
    return "Não calculado";
  }

  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: casasDecimais,
    maximumFractionDigits: casasDecimais,
  }).format(valor);
}

function formatarMoeda(
  valor: ValorDecimal | null,
) {
  if (valor === null) {
    return "Não informado";
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(valor.toString()));
}

function formatarMoedaMetroQuadrado(
  valor: ValorDecimal | null,
) {
  if (valor === null) {
    return "Não informado";
  }

  const moeda = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(valor.toString()));

  return `${moeda}/m²`;
}

function formatarMoedaMetroQuadradoNumero(
  valor: number | null,
) {
  if (valor === null) {
    return "Não calculado";
  }

  const moeda = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);

  return `${moeda}/m²`;
}

function formatarFator(
  valor: ValorDecimal | null,
) {
  if (valor === null) {
    return "Não informado";
  }

  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  }).format(Number(valor.toString()));
}

function formatarTextoEnum(
  valor: string | null,
) {
  if (!valor) {
    return "Não informado";
  }

  return valor
    .toLowerCase()
    .split("_")
    .map(
      (parte) =>
        parte.charAt(0).toUpperCase() +
        parte.slice(1),
    )
    .join(" ");
}

function obterClasseStatus(
  status: string,
) {
  switch (status) {
    case "CONCLUIDA":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";

    case "EM_ANDAMENTO":
      return "border-amber-200 bg-amber-50 text-amber-700";

    case "CANCELADA":
      return "border-red-200 bg-red-50 text-red-700";

    default:
      return "border-slate-200 bg-slate-100 text-slate-700";
  }
}

function calcularEstatisticasInvolutivo(
  amostras: AmostraMercadoResumo[],
) {
  const valores = amostras
    .map((amostra) => {
      if (amostra.valorHomogeneizado === null) {
        return null;
      }

      const numero = Number(
        amostra.valorHomogeneizado.toString(),
      );

      return Number.isFinite(numero)
        ? numero
        : null;
    })
    .filter(
      (valor): valor is number =>
        valor !== null && valor > 0,
    );

  if (valores.length === 0) {
    return {
      quantidade: 0,
      media: null,
      mediana: null,
      menorValor: null,
      maiorValor: null,
      amplitude: null,
      desvioPadraoAmostral: null,
      coeficienteVariacao: null,
    };
  }

  const ordenados = [...valores].sort(
    (a, b) => a - b,
  );

  const soma = valores.reduce(
    (total, valor) => total + valor,
    0,
  );

  const media = soma / valores.length;
  const meio = Math.floor(ordenados.length / 2);

  const mediana =
    ordenados.length % 2 === 0
      ? (ordenados[meio - 1] + ordenados[meio]) / 2
      : ordenados[meio];

  const menorValor = ordenados[0];
  const maiorValor = ordenados[ordenados.length - 1];
  const amplitude = maiorValor - menorValor;

  let desvioPadraoAmostral: number | null = null;
  let coeficienteVariacao: number | null = null;

  if (valores.length > 1) {
    const somaQuadrados = valores.reduce(
      (total, valor) =>
        total + Math.pow(valor - media, 2),
      0,
    );

    desvioPadraoAmostral = Math.sqrt(
      somaQuadrados / (valores.length - 1),
    );

    if (media !== 0) {
      coeficienteVariacao =
        (desvioPadraoAmostral / Math.abs(media)) * 100;
    }
  }

  return {
    quantidade: valores.length,
    media,
    mediana,
    menorValor,
    maiorValor,
    amplitude,
    desvioPadraoAmostral,
    coeficienteVariacao,
  };
}

export default async function PesquisaMercadoPage({
  params,
}: PesquisaMercadoPageProps) {
  await exigirSessaoPagina();

  const {
    id: avaliacaoId,
    pesquisaId,
  } = await params;

  const pesquisa =
    await prisma.pesquisaMercado.findFirst({
      where: {
        id: pesquisaId,
        avaliacaoId,
      },
      include: {
        avaliacao: {
          select: {
            id: true,
            codigo: true,
            titulo: true,
            metodoAvaliacao: true,
          },
        },
        amostras: {
          orderBy: {
            criadoEm: "desc",
          },
        },
        _count: {
          select: {
            amostras: true,
          },
        },
      },
    });

  if (!pesquisa || !pesquisa.avaliacao) {
    notFound();
  }

  const avaliacao = pesquisa.avaliacao;

  const metodoNormalizado = normalizarMetodo(
    avaliacao.metodoAvaliacao,
  );

  const ehInvolutivo = metodoNormalizado.includes(
    "INVOLUTIVO",
  );

  const ehComparativo = metodoNormalizado.includes(
    "COMPARATIVO",
  );

  const pesquisasUrl =
    `/avaliacoes/${avaliacaoId}/pesquisas`;

  const editarUrl =
    `/avaliacoes/${avaliacaoId}` +
    `/pesquisas/${pesquisaId}/editar`;

  const novaAmostraUrl =
    `/avaliacoes/${avaliacaoId}` +
    `/pesquisas/${pesquisaId}` +
    `/amostras/nova`;

  const pesquisaInteligenteUrl =
    `/avaliacoes/${avaliacaoId}` +
    `/pesquisas/${pesquisaId}` +
    `/amostras/ia`;

  const analiseComparativo =
    analisarPesquisaMercado(
      pesquisa.amostras,
    );

  const estatisticasComparativo =
    analiseComparativo.estatisticasSaneadas;

  const estatisticasInvolutivo =
    calcularEstatisticasInvolutivo(
      pesquisa.amostras,
    );

  const quantidadePrevista =
    pesquisa.quantidadeAmostras ?? null;

  const quantidadeCadastrada =
    pesquisa.amostras.length;

  const faltamAmostrasPrevistas =
    quantidadePrevista !== null &&
    quantidadePrevista > 0 &&
    quantidadeCadastrada < quantidadePrevista;

  return (
    <AppLayout
      title={
        ehInvolutivo
          ? "Pesquisa de Mercado — Método Involutivo"
          : "Pesquisa de Mercado"
      }
      subtitle={`${avaliacao.codigo} — ${avaliacao.titulo}`}
      activeItem="Avaliações"
    >
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Link
              href={pesquisasUrl}
              className="text-sm font-semibold text-blue-700 transition hover:text-blue-800"
            >
              ← Voltar para pesquisas
            </Link>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {pesquisa.titulo}
              </h2>

              <span
                className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${obterClasseStatus(
                  pesquisa.status,
                )}`}
              >
                {formatarTextoEnum(pesquisa.status)}
              </span>
            </div>

            <p className="mt-2 text-sm text-slate-500">
              Código: {pesquisa.codigo}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            {ehComparativo ? (
              <PesquisaPrincipalButton
                pesquisaId={pesquisa.id}
                principal={pesquisa.principal}
              />
            ) : null}

            <Link
              href={editarUrl}
              className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Editar pesquisa
            </Link>
          </div>
        </div>

        {analiseComparativo.motivoBloqueio ? (
          <section role="alert" className="rounded-xl border border-red-300 bg-red-50 p-5 text-red-950">
            <h3 className="font-bold">Nova coleta necessária</h3>
            <p className="mt-2">{analiseComparativo.motivoBloqueio}</p>
            <p className="mt-2 text-sm">As estatísticas abaixo são apenas um diagnóstico da pesquisa. O valor unitário não será adotado enquanto houver esse bloqueio.</p>
            <Link href={novaAmostraUrl} className="mt-3 inline-block font-semibold underline">Cadastrar novas amostras</Link>
          </section>
        ) : null}

        {ehInvolutivo ? (
          <section className="rounded-xl border border-violet-200 bg-violet-50 p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-700">
              Método Involutivo
            </p>

            <h3 className="mt-2 text-lg font-bold text-violet-950">
              Pesquisa de apoio ao empreendimento hipotético
            </h3>

            <p className="mt-2 max-w-4xl text-sm leading-6 text-violet-900">
              Esta pesquisa sustenta as premissas de comercialização
              do produto imobiliário do empreendimento hipotético.
              Os valores abaixo não representam diretamente o valor
              do terreno avaliando.
            </p>
          </section>
        ) : null}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Amostras
            </p>

            <p className="mt-2 text-2xl font-bold text-slate-900">
              {pesquisa._count.amostras}
            </p>

            {ehInvolutivo && quantidadePrevista !== null ? (
              <p className="mt-1 text-xs text-slate-500">
                Previstas: {quantidadePrevista}
              </p>
            ) : null}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Data da pesquisa
            </p>

            <p className="mt-2 text-base font-semibold text-slate-900">
              {formatarData(pesquisa.dataPesquisa)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Finalidade
            </p>

            <p className="mt-2 text-base font-semibold text-slate-900">
              {formatarTextoEnum(pesquisa.finalidade)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              {ehInvolutivo ? "Produto pesquisado" : "Tipologia"}
            </p>

            <p className="mt-2 text-base font-semibold text-slate-900">
              {formatarTextoEnum(pesquisa.tipologia)}
            </p>
          </div>
        </section>

        {ehComparativo ? (
          <>
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Resultado do saneamento
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Resultado automático da análise das amostras pelo
                  intervalo de tolerância de ±20% em relação à média aritmética inicial.
                </p>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
                  <p className="text-sm font-medium text-blue-700">
                    Valor unitário adotado
                  </p>

                  <p className="mt-2 text-xl font-bold text-blue-900">
                    {formatarMoedaMetroQuadradoNumero(
                      analiseComparativo.valorUnitarioAdotado,
                    )}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <p className="text-sm font-medium text-slate-600">
                    Amostras iniciais
                  </p>

                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {analiseComparativo.quantidadeInicial}
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                  <p className="text-sm font-medium text-emerald-700">
                    Amostras aceitas
                  </p>

                  <p className="mt-2 text-2xl font-bold text-emerald-900">
                    {analiseComparativo.quantidadeFinal}
                  </p>
                </div>

                <div className="rounded-xl border border-red-200 bg-red-50 p-5">
                  <p className="text-sm font-medium text-red-700">
                    Amostras excluídas
                  </p>

                  <p className="mt-2 text-2xl font-bold text-red-900">
                    {analiseComparativo.quantidadeExcluida}
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-sm text-slate-700">
                  {analiseComparativo.quantidadeValida === 0
                    ? "Nenhuma amostra válida está disponível para o saneamento."
                    : analiseComparativo.houveSaneamento
                      ? `O saneamento excluiu ${analiseComparativo.quantidadeExcluida} ${
                          analiseComparativo.quantidadeExcluida === 1
                            ? "amostra"
                            : "amostras"
                        } considerada(s) discrepante(s).`
                      : "Nenhuma amostra discrepante foi identificada pelo intervalo de tolerância de ±20% em relação à média aritmética inicial."}
                </p>

                {analiseComparativo.quantidadeIgnorada > 0 ? (
                  <p className="mt-2 text-sm text-amber-700">
                    {analiseComparativo.quantidadeIgnorada}{" "}
                    {analiseComparativo.quantidadeIgnorada === 1
                      ? "amostra foi ignorada"
                      : "amostras foram ignoradas"}{" "}
                    por não possuir valor homogeneizado válido.
                  </p>
                ) : null}
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Análise estatística saneada
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Indicadores calculados com base nos valores unitários
                  homogeneizados das amostras.
                </p>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
                  <p className="text-sm font-medium text-blue-700">Média</p>
                  <p className="mt-2 text-xl font-bold text-blue-900">
                    {formatarMoedaMetroQuadradoNumero(
                      estatisticasComparativo.media,
                    )}
                  </p>
                </div>

                <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
                  <p className="text-sm font-medium text-blue-700">Mediana</p>
                  <p className="mt-2 text-xl font-bold text-blue-900">
                    {formatarMoedaMetroQuadradoNumero(
                      estatisticasComparativo.mediana,
                    )}
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                  <p className="text-sm font-medium text-emerald-700">
                    Desvio-padrão
                  </p>
                  <p className="mt-2 text-xl font-bold text-emerald-900">
                    {formatarMoedaMetroQuadradoNumero(
                      estatisticasComparativo.desvioPadraoAmostral,
                    )}
                  </p>
                </div>

                <div className="rounded-xl border border-violet-200 bg-violet-50 p-5">
                  <p className="text-sm font-medium text-violet-700">
                    Coeficiente de variação
                  </p>
                  <p className="mt-2 text-xl font-bold text-violet-900">
                    {estatisticasComparativo.coeficienteVariacao !== null
                      ? `${formatarNumero(
                          estatisticasComparativo.coeficienteVariacao,
                        )}%`
                      : "Não calculado"}
                  </p>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
                  <p className="text-sm font-medium text-amber-700">
                    Amplitude
                  </p>
                  <p className="mt-2 text-xl font-bold text-amber-900">
                    {formatarMoedaMetroQuadradoNumero(
                      estatisticasComparativo.amplitude,
                    )}
                  </p>
                </div>
              </div>

              <dl className="mt-6 grid gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-sm font-medium text-slate-500">
                    Valores válidos
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-slate-900">
                    {estatisticasComparativo.quantidade}
                  </dd>
                </div>

                <div>
                  <dt className="text-sm font-medium text-slate-500">
                    Menor valor
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-slate-900">
                    {formatarMoedaMetroQuadradoNumero(
                      estatisticasComparativo.menorValor,
                    )}
                  </dd>
                </div>

                <div>
                  <dt className="text-sm font-medium text-slate-500">
                    Maior valor
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-slate-900">
                    {formatarMoedaMetroQuadradoNumero(
                      estatisticasComparativo.maiorValor,
                    )}
                  </dd>
                </div>

                <div>
                  <dt className="text-sm font-medium text-slate-500">
                    Variância amostral
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-slate-900">
                    {formatarNumero(
                      estatisticasComparativo.varianciaAmostral,
                    )}
                  </dd>
                </div>
              </dl>

              {estatisticasComparativo.quantidade === 0 ? (
                <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
                  <p className="text-sm text-amber-800">
                    Nenhuma amostra possui valor homogeneizado válido para o
                    cálculo estatístico.
                  </p>
                </div>
              ) : null}

              {estatisticasComparativo.quantidade === 1 ? (
                <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
                  <p className="text-sm text-blue-800">
                    Com apenas uma amostra, não é possível calcular o
                    desvio-padrão amostral, a variância amostral e o
                    coeficiente de variação.
                  </p>
                </div>
              ) : null}
            </section>
          </>
        ) : null}

        {ehInvolutivo ? (
          <section className="rounded-xl border border-violet-200 bg-white p-6 shadow-sm">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-700">
                Produto imobiliário
              </p>

              <h3 className="mt-2 text-lg font-semibold text-slate-900">
                Análise de mercado do empreendimento hipotético
              </h3>

              <p className="mt-1 max-w-4xl text-sm leading-6 text-slate-500">
                Síntese descritiva dos valores unitários ajustados das unidades
                pesquisadas. Esta análise fundamenta as premissas de
                comercialização, mas não substitui o cálculo residual do
                Método Involutivo.
              </p>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-xl border border-violet-200 bg-violet-50 p-5">
                <p className="text-sm font-medium text-violet-700">
                  Valor unitário médio de referência
                </p>
                <p className="mt-2 text-xl font-bold text-violet-950">
                  {formatarMoedaMetroQuadradoNumero(
                    estatisticasInvolutivo.media,
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-600">Mediana</p>
                <p className="mt-2 text-xl font-bold text-slate-900">
                  {formatarMoedaMetroQuadradoNumero(
                    estatisticasInvolutivo.mediana,
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-600">
                  Menor valor unitário
                </p>
                <p className="mt-2 text-xl font-bold text-slate-900">
                  {formatarMoedaMetroQuadradoNumero(
                    estatisticasInvolutivo.menorValor,
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-600">
                  Maior valor unitário
                </p>
                <p className="mt-2 text-xl font-bold text-slate-900">
                  {formatarMoedaMetroQuadradoNumero(
                    estatisticasInvolutivo.maiorValor,
                  )}
                </p>
              </div>
            </div>

            <dl className="mt-6 grid gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-sm font-medium text-slate-500">
                  Valores válidos
                </dt>
                <dd className="mt-1 text-base font-semibold text-slate-900">
                  {estatisticasInvolutivo.quantidade}
                </dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-slate-500">
                  Desvio-padrão amostral
                </dt>
                <dd className="mt-1 text-base font-semibold text-slate-900">
                  {formatarMoedaMetroQuadradoNumero(
                    estatisticasInvolutivo.desvioPadraoAmostral,
                  )}
                </dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-slate-500">
                  Coeficiente de variação
                </dt>
                <dd className="mt-1 text-base font-semibold text-slate-900">
                  {estatisticasInvolutivo.coeficienteVariacao !== null
                    ? `${formatarNumero(
                        estatisticasInvolutivo.coeficienteVariacao,
                      )}%`
                    : "Não calculado"}
                </dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-slate-500">
                  Amplitude
                </dt>
                <dd className="mt-1 text-base font-semibold text-slate-900">
                  {formatarMoedaMetroQuadradoNumero(
                    estatisticasInvolutivo.amplitude,
                  )}
                </dd>
              </div>
            </dl>

            <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
              <p className="text-sm leading-6 text-blue-900">
                O PERITUS ainda não altera automaticamente a Receita Geral de
                Vendas a partir desta pesquisa. A ligação entre a pesquisa de
                comercialização, a área vendável do empreendimento e o VGV
                será a próxima etapa do Método Involutivo.
              </p>
            </div>
          </section>
        ) : null}

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">
            Delimitação da pesquisa
          </h3>

          <dl className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-sm font-medium text-slate-500">Cidade</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {pesquisa.cidade ?? "Não informada"}
              </dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-slate-500">Estado</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {pesquisa.estado ?? "Não informado"}
              </dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-slate-500">
                Bairro ou região
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {pesquisa.bairroRegiao ?? "Não informado"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">
            {ehInvolutivo
              ? "Faixas do produto pesquisado"
              : "Faixas consideradas"}
          </h3>

          <dl className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <dt className="text-sm font-medium text-slate-500">
                {ehInvolutivo
                  ? "Área mínima das unidades"
                  : "Área mínima"}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {formatarDecimal(pesquisa.areaMinima, "m²")}
              </dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-slate-500">
                {ehInvolutivo
                  ? "Área máxima das unidades"
                  : "Área máxima"}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {formatarDecimal(pesquisa.areaMaxima, "m²")}
              </dd>
            </div>

            {ehInvolutivo ? (
              <div>
                <dt className="text-sm font-medium text-slate-500">
                  Elementos previstos
                </dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900">
                  {quantidadePrevista ?? "Não informado"}
                </dd>
              </div>
            ) : null}

            <div>
              <dt className="text-sm font-medium text-slate-500">
                {ehInvolutivo ? "Preço mínimo de venda" : "Valor mínimo"}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {formatarMoeda(pesquisa.valorMinimo)}
              </dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-slate-500">
                {ehInvolutivo ? "Preço máximo de venda" : "Valor máximo"}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {formatarMoeda(pesquisa.valorMaximo)}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">Observações</h3>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">
            {pesquisa.observacoes ?? "Nenhuma observação registrada."}
          </p>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-200 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                {ehInvolutivo
                  ? "Elementos de mercado do produto"
                  : "Amostras de mercado"}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                {ehInvolutivo
                  ? "Unidades ou produtos imobiliários utilizados para fundamentar as premissas de comercialização do empreendimento hipotético."
                  : "Imóveis utilizados na composição da pesquisa."}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              {!ehInvolutivo && (
                <Link
                  href={pesquisaInteligenteUrl}
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 px-5 text-sm font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100"
                >
                  Buscar com PERITUS AI
                </Link>
              )}

              <Link
                href={novaAmostraUrl}
                className="inline-flex h-11 items-center justify-center rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                {ehInvolutivo ? "Novo elemento" : "Nova amostra"}
              </Link>
            </div>
          </div>

          {pesquisa.amostras.length === 0 ? (
            <div className="m-6 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                {ehInvolutivo
                  ? "Nenhum elemento cadastrado"
                  : "Nenhuma amostra cadastrada"}
              </p>

              <p className="mt-2 text-sm text-slate-500">
                {ehInvolutivo
                  ? "Cadastre unidades ou produtos de mercado usados como referência para o empreendimento hipotético."
                  : "Cadastre os imóveis comparáveis utilizados nesta pesquisa."}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1250px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Fonte</th>
                      <th className="px-5 py-4">Tipo</th>
                      <th className="px-5 py-4">Localização</th>
                      <th className="px-5 py-4 text-right">Área</th>
                      <th className="px-5 py-4 text-right">Oferta</th>
                      <th className="px-5 py-4 text-right">R$/m²</th>
                      <th className="px-5 py-4 text-right">Fator</th>
                      <th className="px-5 py-4 text-right">
                        {ehInvolutivo ? "Unitário ajustado" : "Homogeneizado"}
                      </th>
                      <th className="px-5 py-4 text-right">Ações</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {pesquisa.amostras.map((amostra) => {
                      const localizacao = [
                        amostra.bairro,
                        amostra.cidade,
                        amostra.estado,
                      ]
                        .filter(Boolean)
                        .join(" — ");

                      const editarAmostraUrl =
                        `/avaliacoes/${avaliacaoId}` +
                        `/pesquisas/${pesquisaId}` +
                        `/amostras/${amostra.id}/editar`;

                      return (
                        <tr
                          key={amostra.id}
                          className="transition hover:bg-slate-50"
                        >
                          <td className="px-5 py-4">
                            <p className="font-semibold text-slate-900">
                              {amostra.fonte ?? "Não informada"}
                            </p>
                            {amostra.telefoneContato ? (
                              <p className="mt-1 text-xs text-slate-500">
                                {amostra.telefoneContato}
                              </p>
                            ) : null}
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-600">
                            {formatarTextoEnum(amostra.tipoImovel)}
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm text-slate-700">
                              {localizacao || "Não informada"}
                            </p>
                            {amostra.endereco ? (
                              <p className="mt-1 max-w-60 truncate text-xs text-slate-500">
                                {amostra.endereco}
                              </p>
                            ) : null}
                          </td>

                          <td className="px-5 py-4 text-right text-sm font-medium text-slate-700">
                            {formatarDecimal(amostra.area, "m²")}
                          </td>

                          <td className="px-5 py-4 text-right text-sm font-medium text-slate-700">
                            {formatarMoeda(amostra.valorOferta)}
                          </td>

                          <td className="px-5 py-4 text-right text-sm font-semibold text-blue-700">
                            {formatarMoedaMetroQuadrado(
                              amostra.valorMetroQuadrado,
                            )}
                          </td>

                          <td className="px-5 py-4 text-right text-sm text-slate-600">
                            {formatarFator(amostra.fatorOferta)}
                          </td>

                          <td className="px-5 py-4 text-right text-sm font-semibold text-emerald-700">
                            {formatarMoedaMetroQuadrado(
                              amostra.valorHomogeneizado,
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-4 whitespace-nowrap">
                              {amostra.link ? (
                                <a
                                  href={amostra.link}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-sm font-semibold text-blue-700 transition hover:text-blue-900"
                                >
                                  Anúncio
                                </a>
                              ) : (
                                <span className="text-sm text-slate-400">
                                  Sem link
                                </span>
                              )}

                              <Link
                                href={editarAmostraUrl}
                                className="text-sm font-semibold text-emerald-700 transition hover:text-emerald-900"
                              >
                                Editar
                              </Link>

                              <ExcluirAmostraButton
                                avaliacaoId={avaliacaoId}
                                pesquisaId={pesquisaId}
                                amostraId={amostra.id}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-slate-200 bg-slate-50 px-6 py-4">
                <p className="text-sm text-slate-600">
                  Total:{" "}
                  <strong className="text-slate-900">
                    {pesquisa.amostras.length}
                  </strong>{" "}
                  {ehInvolutivo
                    ? pesquisa.amostras.length === 1
                      ? "elemento cadastrado"
                      : "elementos cadastrados"
                    : pesquisa.amostras.length === 1
                      ? "amostra cadastrada"
                      : "amostras cadastradas"}
                  .
                </p>

                {ehInvolutivo && quantidadePrevista !== null ? (
                  <p className="mt-1 text-xs text-slate-500">
                    Quantidade prevista: {quantidadePrevista}.
                  </p>
                ) : null}
              </div>
            </>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                {ehInvolutivo
                  ? "Conclusão da pesquisa de comercialização"
                  : "Conclusão da pesquisa"}
              </h3>

              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                {ehInvolutivo
                  ? "Conclua esta pesquisa quando os elementos de mercado usados para fundamentar o produto imobiliário e seus preços de comercialização estiverem cadastrados e revisados."
                  : "Finalize a pesquisa quando todas as amostras estiverem cadastradas e revisadas. Depois disso, o fluxo da avaliação avançará automaticamente para a etapa de laudo."}
              </p>

              {ehInvolutivo && faltamAmostrasPrevistas ? (
                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
                  <p className="text-sm font-medium text-amber-900">
                    Foram previstos {quantidadePrevista} elementos, mas apenas{" "}
                    {quantidadeCadastrada} estão cadastrados. Revise essa
                    diferença antes de considerar a pesquisa completa.
                  </p>
                </div>
              ) : null}
            </div>

            <FinalizarPesquisaButton
              avaliacaoId={avaliacaoId}
              pesquisaId={pesquisa.id}
              titulo={pesquisa.titulo}
              quantidadeAmostras={pesquisa.amostras.length}
              status={pesquisa.status}
            />
          </div>
        </section>
      </div>
    </AppLayout>
  );
}