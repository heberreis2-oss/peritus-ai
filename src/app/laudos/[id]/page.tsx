import { emitirLaudoOficial } from "@/app/laudos/actions";
import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

type LaudoDetalhesPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const statusConfig: Record<
  string,
  {
    label: string;
    className: string;
  }
> = {
  RASCUNHO: {
    label: "Rascunho",
    className: "border-slate-200 bg-slate-100 text-slate-700",
  },
  EM_ELABORACAO: {
    label: "Em elaboração",
    className: "border-blue-200 bg-blue-50 text-blue-700",
  },
  REVISAO: {
    label: "Em revisão",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  CONCLUIDO: {
    label: "Concluído",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  CANCELADO: {
    label: "Cancelado",
    className: "border-red-200 bg-red-50 text-red-700",
  },
};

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

function formatarDataHora(data: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(data);
}

function formatarMoeda(valor: unknown) {
  if (valor === null || valor === undefined) {
    return "Não informado";
  }

  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    return "Não informado";
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(numero);
}


function formatarDecimal(
  valor: unknown,
  sufixo = "",
  casasDecimais = 2,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não informado";
  }

  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    return "Não informado";
  }

  const texto =
    new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits:
        casasDecimais,
      maximumFractionDigits:
        casasDecimais,
    }).format(numero);

  return sufixo
    ? `${texto} ${sufixo}`
    : texto;
}

function formatarPercentualFator(
  valor: unknown,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não informado";
  }

  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    return "Não informado";
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numero);
}

function normalizarMetodo(
  valor: string | null | undefined,
) {
  return (valor ?? "")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function formatarEnum(valor: string | null) {
  if (!valor) {
    return "Não informada";
  }

  return valor
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letra) => letra.toUpperCase());
}

function formatarStatusPesquisa(
  valor: string | null,
) {
  if (!valor) {
    return "Não informado";
  }

  const normalizado = valor
    .trim()
    .toUpperCase();

  const rotulos: Record<
    string,
    string
  > = {
    RASCUNHO: "Rascunho",
    EM_ANDAMENTO: "Em andamento",
    CONCLUIDA: "Concluída",
    CANCELADA: "Cancelada",
  };

  return (
    rotulos[normalizado] ??
    formatarEnum(valor)
  );
}

function formatarFinalidade(
  valor: string | null,
) {
  if (!valor) {
    return "Não informada";
  }

  const normalizado = valor
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      "",
    );

  const rotulos: Record<
    string,
    string
  > = {
    COMPRA_VENDA:
      "Compra e venda",
    LOCACAO:
      "Locação",
    FINANCIAMENTO:
      "Financiamento",
    GARANTIA:
      "Garantia",
    JUDICIAL:
      "Judicial",
    INVENTARIO:
      "Inventário",
    DESAPROPRIACAO:
      "Desapropriação",
    OUTRA:
      "Outra",
  };

  return (
    rotulos[normalizado] ??
    formatarEnum(valor)
  );
}

function montarEndereco(imovel: {
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
  cep: string | null;
}) {
  const linhaPrincipal = [
    imovel.logradouro,
    imovel.numero,
    imovel.complemento,
  ]
    .filter(Boolean)
    .join(", ");

  const localidade = [imovel.bairro, imovel.cidade, imovel.estado]
    .filter(Boolean)
    .join(" - ");

  const partes = [linhaPrincipal, localidade];

  if (imovel.cep) {
    partes.push(`CEP ${imovel.cep}`);
  }

  return partes.filter(Boolean).join(" | ") || "Endereço não informado";
}

function CampoDetalhe({
  titulo,
  valor,
}: {
  titulo: string;
  valor: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {titulo}
      </dt>
      <dd className="mt-1 break-words text-sm font-medium text-slate-900">
        {valor || "Não informado"}
      </dd>
    </div>
  );
}

export default async function LaudoDetalhesPage({
  params,
}: LaudoDetalhesPageProps) {
  const { id } = await params;

  const laudo = await prisma.laudo.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
      codigo: true,
      titulo: true,
      tipo: true,
      finalidade: true,
      dataEmissao: true,
      valorAvaliado: true,
      metodoAvaliacao: true,
      grauFundamentacao: true,
      responsavelTecnico: true,
      registroProfissional: true,
      descricaoImovel: true,
      conclusao: true,
      observacoes: true,
      arquivoUrl: true,
      status: true,
      criadoEm: true,
      atualizadoEm: true,
      cliente: {
        select: {
          id: true,
          codigo: true,
          nome: true,
          cpfCnpj: true,
          email: true,
          telefone: true,
          celular: true,
        },
      },
      imovel: {
        select: {
          id: true,
          codigo: true,
          titulo: true,
          tipo: true,
          cep: true,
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
      avaliacao: {
        select: {
          id: true,
          codigo: true,
          titulo: true,
          status: true,
          valorAvaliado: true,
          metodoAvaliacao: true,
          grauFundamentacao: true,
          responsavelTecnico: true,
          registroProfissional: true,

          calculoValorLocativo: {
            select: {
              pesquisaMercadoId:
                true,
              areaAdotada:
                true,
              valorUnitarioReferencia:
                true,
              valorLocativoCalculado:
                true,
              valorAdotado:
                true,
              justificativaAreaAdotada:
                true,
              observacoes:
                true,
            },
          },

          calculoInvolutivo: {
            select: {
              pesquisaMercadoId: true,
              areaComercializavel: true,
              valorUnitarioReferencia: true,
              receitaGeralVendas: true,
              custosUrbanizacao: true,
              custosConstrucao: true,
              despesasAdicionais: true,
              lucroEmpreendedor: true,
              valorCalculado: true,
              valorAdotado: true,
              observacoes: true,
            },
          },

          vistorias: {
            where: {
              status: {
                not: "CANCELADA",
              },
            },
            select: {
              id: true,
              status: true,
              dataRealizada: true,
              _count: {
                select: {
                  fotos: true,
                },
              },
            },
          },
          pesquisas: {
            where: {
              status: {
                not: "CANCELADA",
              },
            },
            select: {
              id: true,
              codigo: true,
              titulo: true,
              status: true,
              finalidade: true,
              tipologia: true,
              cidade: true,
              estado: true,
              bairroRegiao: true,
              _count: {
                select: {
                  amostras: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!laudo) {
    notFound();
  }

  const status =
    statusConfig[laudo.status] ?? {
      label: formatarEnum(laudo.status),
      className:
        "border-slate-200 bg-slate-100 text-slate-700",
    };

  const avaliacao =
    laudo.avaliacao;

  const vistoriaRealizada =
    avaliacao?.vistorias.some(
      (vistoria) =>
        vistoria.status ===
          "REALIZADA" ||
        vistoria.dataRealizada !==
          null,
    ) ?? false;

  const quantidadeFotos =
    avaliacao?.vistorias.reduce(
      (total, vistoria) =>
        total +
        vistoria._count.fotos,
      0,
    ) ?? 0;

  const pesquisaConcluida =
    avaliacao?.pesquisas.some(
      (pesquisa) =>
        pesquisa.status ===
        "CONCLUIDA",
    ) ?? false;

  const quantidadeAmostras =
    avaliacao?.pesquisas.reduce(
      (total, pesquisa) =>
        total +
        pesquisa._count.amostras,
      0,
    ) ?? 0;

  const valorAvaliadoExibido =
    avaliacao?.valorAvaliado ??
    laudo.valorAvaliado;

  const metodoExibido =
    avaliacao?.metodoAvaliacao ??
    laudo.metodoAvaliacao;

  const grauFundamentacaoExibido =
    avaliacao
      ?.grauFundamentacao ??
    laudo.grauFundamentacao;

  const responsavelExibido =
    avaliacao
      ?.responsavelTecnico ??
    laudo.responsavelTecnico;

  const registroExibido =
    avaliacao
      ?.registroProfissional ??
    laudo.registroProfissional;

  const calculoInvolutivo =
    avaliacao?.calculoInvolutivo ??
    null;

  const calculoValorLocativo =
    avaliacao?.calculoValorLocativo ??
    null;

  const finalidadeNormalizada =
    (
      laudo.finalidade ?? ""
    )
      .trim()
      .toUpperCase()
      .normalize("NFD")
      .replace(
        /[\u0300-\u036f]/g,
        "",
      );

  const ehLocacao =
    finalidadeNormalizada ===
    "LOCACAO";


  const metodoNormalizado =
    normalizarMetodo(
      metodoExibido,
    );

  const ehMetodoInvolutivo =
    metodoNormalizado.includes(
      "INVOLUTIVO",
    );

  const ehMetodoQuantificacaoCusto =
    metodoNormalizado.includes(
      "QUANTIFICACAO",
    ) ||
    metodoNormalizado.includes(
      "CUSTO",
    );

  const exigePesquisaMercado =
    !ehMetodoQuantificacaoCusto;

  const pesquisaInvolutivo =
    calculoInvolutivo
      ?.pesquisaMercadoId
      ? avaliacao?.pesquisas.find(
          (pesquisa) =>
            pesquisa.id ===
            calculoInvolutivo
              .pesquisaMercadoId,
        ) ?? null
      : null;

  const pesquisaLocacao =
    calculoValorLocativo
      ?.pesquisaMercadoId
      ? avaliacao?.pesquisas.find(
          (pesquisa) =>
            pesquisa.id ===
            calculoValorLocativo
              .pesquisaMercadoId,
        ) ?? null
      : null;

  const valorLucroEmpreendedor =
    calculoInvolutivo
      ?.receitaGeralVendas !==
        null &&
      calculoInvolutivo
        ?.receitaGeralVendas !==
        undefined &&
      calculoInvolutivo
        ?.lucroEmpreendedor !==
        null &&
      calculoInvolutivo
        ?.lucroEmpreendedor !==
        undefined
      ? Number(
          calculoInvolutivo
            .receitaGeralVendas,
        ) *
        Number(
          calculoInvolutivo
            .lucroEmpreendedor,
        )
      : null;

  const tipoImovelNormalizado = (
    laudo.imovel?.tipo ?? ""
  )
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const ehTerreno =
    tipoImovelNormalizado.includes("TERRENO");

  const pendencias: string[] = [];

  if (!avaliacao) {
    pendencias.push(
      "Vincular uma avaliação ao laudo.",
    );
  } else {
    if (!vistoriaRealizada) {
      pendencias.push(
        "Concluir a vistoria.",
      );
    }

    if (!ehTerreno && quantidadeFotos < 1) {
      pendencias.push(
        "Cadastrar pelo menos uma fotografia da vistoria.",
      );
    }

    if (
      exigePesquisaMercado &&
      !pesquisaConcluida
    ) {
      pendencias.push(
        "Concluir a pesquisa de mercado.",
      );
    }

    if (
      exigePesquisaMercado &&
      quantidadeAmostras < 1
    ) {
      pendencias.push(
        "Cadastrar pelo menos uma amostra de mercado.",
      );
    }

    if (
      valorAvaliadoExibido ===
      null
    ) {
      pendencias.push(
        "Concluir a avaliação de mercado.",
      );
    }

    if (!responsavelExibido) {
      pendencias.push(
        "Informar o responsável técnico.",
      );
    }

    if (!registroExibido) {
      pendencias.push(
        "Informar o registro profissional.",
      );
    }
  }

  const totalVerificacoes =
    exigePesquisaMercado
      ? ehTerreno
        ? 6
        : 7
      : ehTerreno
        ? 4
        : 5;

  const verificacoesConcluidas =
    Math.max(
      0,
      totalVerificacoes -
        pendencias.length,
    );

  const percentualConclusao =
    Math.round(
      (verificacoesConcluidas /
        totalVerificacoes) *
        100,
    );

  const laudoPronto =
    pendencias.length === 0;

  const pdfHref =
    avaliacao
      ? `/api/laudo/${avaliacao.id}/pdf?modo=${
          laudoPronto
            ? "final"
            : "rascunho"
        }`
      : "";

  const vistoriaDestino =
    avaliacao?.vistorias.find(
      (vistoria) =>
        vistoria.status ===
          "REALIZADA" ||
        vistoria.dataRealizada !==
          null,
    ) ??
    avaliacao?.vistorias[0] ??
    null;

  function obterLinkPendencia(
    pendencia: string,
  ) {
    if (!avaliacao) {
      return null;
    }

    if (
      pendencia.includes(
        "fotografia",
      ) &&
      vistoriaDestino
    ) {
      return (
        `/avaliacoes/${avaliacao.id}` +
        `/vistorias/${vistoriaDestino.id}`
      );
    }

    if (
      pendencia.includes(
        "avaliação de mercado",
      )
    ) {
      return `/avaliacoes/${avaliacao.id}/resultado`;
    }

    return null;
  }

  const laudoId = laudo.id;
  const avaliacaoId =
    avaliacao?.id ?? null;

  async function emitirEBaixarLaudo() {
    "use server";

    if (!avaliacaoId) {
      throw new Error(
        "O laudo não possui uma avaliação vinculada.",
      );
    }

    await emitirLaudoOficial(
      laudoId,
    );

    redirect(
      `/api/laudo/${avaliacaoId}/pdf?modo=final`,
    );
  }

  return (
    <AppLayout
      title="Detalhes do Laudo"
      subtitle={`Consulte as informações do laudo ${laudo.codigo}`}
      activeItem="Laudos"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">
                {laudo.titulo}
              </h1>

              <span
                className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${status.className}`}
              >
                {status.label}
              </span>
            </div>

            <p className="mt-2 text-sm text-slate-500">
              Código:{" "}
              <span className="font-semibold text-slate-700">
                {laudo.codigo}
              </span>
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/laudos"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Voltar
            </Link>

            {avaliacao ? (
              laudoPronto ? (
                <form
                  action={emitirEBaixarLaudo}
                >
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
                  >
                    Emitir laudo oficial
                  </button>
                </form>
              ) : (
                <a
                  href={pdfHref}
                  className="inline-flex items-center justify-center rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700"
                >
                  Baixar rascunho
                </a>
              )
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex cursor-not-allowed items-center justify-center rounded-lg bg-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-500"
                title="Este laudo não possui uma avaliação vinculada."
              >
                Gerar PDF
              </button>
            )}

            <Link
              href={`/laudos/${laudo.id}/editar`}
              className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              Editar laudo
            </Link>
          </div>
        </div>

        <section
          className={`rounded-xl border p-6 shadow-sm ${
            laudoPronto
              ? "border-emerald-200 bg-emerald-50"
              : "border-amber-200 bg-amber-50"
          }`}
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h2
                className={`text-lg font-bold ${
                  laudoPronto
                    ? "text-emerald-900"
                    : "text-amber-900"
                }`}
              >
                {laudoPronto
                  ? "Laudo pronto para emissão"
                  : "Laudo em rascunho"}
              </h2>

              <p
                className={`mt-1 text-sm ${
                  laudoPronto
                    ? "text-emerald-800"
                    : "text-amber-800"
                }`}
              >
                {laudoPronto
                  ? "Todas as verificações obrigatórias foram concluídas."
                  : "Ainda existem pendências antes da emissão oficial."}
              </p>
            </div>

            <span
              className={`inline-flex w-fit rounded-full border px-3 py-1 text-xs font-bold ${
                laudoPronto
                  ? "border-emerald-300 bg-white text-emerald-700"
                  : "border-amber-300 bg-white text-amber-700"
              }`}
            >
              {laudoPronto
                ? "Pronto para emitir"
                : `${pendencias.length} pendência${
                    pendencias.length === 1
                      ? ""
                      : "s"
                  }`}
            </span>
          </div>

          <div className="mt-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p
                  className={`text-sm font-semibold ${
                    laudoPronto
                      ? "text-emerald-900"
                      : "text-amber-900"
                  }`}
                >
                  Progresso para emissão
                </p>

                <p
                  className={`mt-1 text-xs ${
                    laudoPronto
                      ? "text-emerald-700"
                      : "text-amber-700"
                  }`}
                >
                  {verificacoesConcluidas} de{" "}
                  {totalVerificacoes} verificações
                  concluídas
                </p>
              </div>

              <strong
                className={`text-2xl ${
                  laudoPronto
                    ? "text-emerald-700"
                    : "text-amber-700"
                }`}
              >
                {percentualConclusao}%
              </strong>
            </div>

            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/80">
              <div
                className={`h-full rounded-full transition-all ${
                  laudoPronto
                    ? "bg-emerald-600"
                    : "bg-amber-500"
                }`}
                style={{
                  width: `${percentualConclusao}%`,
                }}
              />
            </div>
          </div>

          {!laudoPronto ? (
            <div className="mt-5">
              <p className="text-sm font-semibold text-amber-900">
                O que falta concluir
              </p>

              <ul className="mt-3 space-y-2 text-sm text-amber-900">
                {pendencias.map(
                  (pendencia) => {
                    const href =
                      obterLinkPendencia(
                        pendencia,
                      );

                    return (
                      <li
                        key={pendencia}
                        className="flex items-center gap-2 rounded-lg border border-amber-200 bg-white/70 px-3 py-2"
                      >
                        <span
                          aria-hidden="true"
                          className="font-bold"
                        >
                          •
                        </span>

                        {href ? (
                          <Link
                            href={href}
                            className="font-semibold text-amber-900 underline decoration-amber-400 underline-offset-4 transition hover:text-amber-700"
                          >
                            {pendencia}
                            {" →"}
                          </Link>
                        ) : (
                          <span>
                            {pendencia}
                          </span>
                        )}
                      </li>
                    );
                  },
                )}
              </ul>
            </div>
          ) : null}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Dados do laudo
          </h2>

          <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <CampoDetalhe titulo="Tipo" valor={laudo.tipo} />
            <CampoDetalhe
              titulo="Finalidade"
              valor={formatarFinalidade(laudo.finalidade)}
            />
            <CampoDetalhe
              titulo="Data de emissão"
              valor={formatarData(laudo.dataEmissao)}
            />
            <CampoDetalhe
              titulo={
                ehLocacao
                  ? "Valor locativo mensal"
                  : "Valor avaliado"
              }
              valor={formatarMoeda(valorAvaliadoExibido)}
            />
            <CampoDetalhe
              titulo="Método de avaliação"
              valor={metodoExibido ?? "Não informado"}
            />
            <CampoDetalhe
              titulo="Grau de fundamentação"
              valor={grauFundamentacaoExibido ?? "Será definido na etapa técnica"}
            />
            <CampoDetalhe
              titulo="Responsável técnico"
              valor={responsavelExibido ?? "Não informado"}
            />
            <CampoDetalhe
              titulo="Registro profissional"
              valor={registroExibido ?? "Não informado"}
            />
            <CampoDetalhe titulo="Status" valor={status.label} />
          </dl>
        </section>

        <div className="grid gap-6 xl:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-lg font-semibold text-slate-900">
              Cliente
            </h2>

            {laudo.cliente ? (
              <div className="space-y-5">
                <dl className="grid gap-5 sm:grid-cols-2">
                  <CampoDetalhe
                    titulo="Código"
                    valor={laudo.cliente.codigo}
                  />
                  <CampoDetalhe
                    titulo="Nome"
                    valor={laudo.cliente.nome}
                  />
                  <CampoDetalhe
                    titulo="CPF/CNPJ"
                    valor={laudo.cliente.cpfCnpj ?? "Não informado"}
                  />
                  <CampoDetalhe
                    titulo="E-mail"
                    valor={laudo.cliente.email ?? "Não informado"}
                  />
                  <CampoDetalhe
                    titulo="Telefone"
                    valor={
                      laudo.cliente.celular ??
                      laudo.cliente.telefone ??
                      "Não informado"
                    }
                  />
                </dl>

                <Link
                  href={`/clientes/${laudo.cliente.id}`}
                  className="inline-flex text-sm font-semibold text-blue-700 transition hover:text-blue-900"
                >
                  Ver cadastro do cliente
                </Link>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Nenhum cliente foi vinculado a este laudo.
              </p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-lg font-semibold text-slate-900">
              Imóvel
            </h2>

            {laudo.imovel ? (
              <div className="space-y-5">
                <dl className="grid gap-5 sm:grid-cols-2">
                  <CampoDetalhe
                    titulo="Código"
                    valor={laudo.imovel.codigo}
                  />
                  <CampoDetalhe
                    titulo="Título"
                    valor={laudo.imovel.titulo}
                  />
                  <CampoDetalhe
                    titulo="Tipo"
                    valor={formatarEnum(laudo.imovel.tipo)}
                  />
                  <CampoDetalhe
                    titulo="Endereço"
                    valor={montarEndereco(laudo.imovel)}
                  />
                  {[
                    "APARTAMENTO",
                    "SALA_COMERCIAL",
                    "LOJA",
                  ].includes(
                    tipoImovelNormalizado,
                  ) ? (
                    <CampoDetalhe
                      titulo="Área privativa"
                      valor={
                        laudo.imovel.areaPrivativa
                          ? `${Number(
                              laudo.imovel.areaPrivativa,
                            ).toLocaleString("pt-BR")} m²`
                          : "Não informada"
                      }
                    />
                  ) : (
                    <>
                      <CampoDetalhe
                        titulo="Área do terreno"
                        valor={
                          laudo.imovel.areaTerreno
                            ? `${Number(
                                laudo.imovel.areaTerreno,
                              ).toLocaleString("pt-BR")} m²`
                            : "Não informada"
                        }
                      />

                      <CampoDetalhe
                        titulo="Área construída"
                        valor={
                          laudo.imovel.areaConstruida
                            ? `${Number(
                                laudo.imovel.areaConstruida,
                              ).toLocaleString("pt-BR")} m²`
                            : "Não informada"
                        }
                      />

                      <CampoDetalhe
                        titulo="Área privativa"
                        valor={
                          laudo.imovel.areaPrivativa
                            ? `${Number(
                                laudo.imovel.areaPrivativa,
                              ).toLocaleString("pt-BR")} m²`
                            : "Não informada"
                        }
                      />
                    </>
                  )}
                </dl>

                <Link
                  href={`/imoveis/${laudo.imovel.id}`}
                  className="inline-flex text-sm font-semibold text-blue-700 transition hover:text-blue-900"
                >
                  Ver cadastro do imóvel
                </Link>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Nenhum imóvel foi vinculado a este laudo.
              </p>
            )}
          </section>
        </div>

        {laudo.avaliacao && (
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-lg font-semibold text-slate-900">
              Avaliação vinculada
            </h2>

            <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <CampoDetalhe
                titulo="Código"
                valor={laudo.avaliacao.codigo}
              />
              <CampoDetalhe
                titulo="Título"
                valor={laudo.avaliacao.titulo}
              />
              <CampoDetalhe
                titulo="Status"
                valor={formatarEnum(laudo.avaliacao.status)}
              />
              <div className="flex items-end">
                <Link
                  href={`/avaliacoes/${laudo.avaliacao.id}`}
                  className="text-sm font-semibold text-blue-700 transition hover:text-blue-900"
                >
                  Ver avaliação
                </Link>
              </div>
            </dl>
          </section>
        )}

        {ehLocacao &&
        calculoValorLocativo ? (
          <section className="overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-sm">
            <div className="border-b border-emerald-100 bg-emerald-50 px-6 py-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
                Memória técnica
              </p>

              <h2 className="mt-2 text-xl font-bold text-emerald-950">
                Valor Locativo
              </h2>

              <p className="mt-2 max-w-4xl text-sm leading-6 text-emerald-900">
                Determinação do valor locativo mensal pelo Método Comparativo Direto de Dados de Mercado.
              </p>
            </div>

            <div className="space-y-6 p-6">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Pesquisa de mercado utilizada
                </h3>

                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  {pesquisaLocacao ? (
                    <>
                      <p className="font-semibold text-slate-900">
                        {pesquisaLocacao.codigo}
                        {" — "}
                        {pesquisaLocacao.titulo}
                      </p>

                      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <CampoDetalhe
                          titulo="Tipologia pesquisada"
                          valor={
                            pesquisaLocacao.tipologia
                              ? formatarEnum(
                                  pesquisaLocacao.tipologia,
                                )
                              : "Não informada"
                          }
                        />

                        <CampoDetalhe
                          titulo="Região"
                          valor={
                            [
                              pesquisaLocacao.bairroRegiao,
                              pesquisaLocacao.cidade,
                              pesquisaLocacao.estado,
                            ]
                              .filter(Boolean)
                              .join(" — ") ||
                            "Não informada"
                          }
                        />

                        <CampoDetalhe
                          titulo="Elementos cadastrados"
                          valor={
                            pesquisaLocacao
                              ._count.amostras
                          }
                        />

                        <CampoDetalhe
                          titulo="Status"
                          valor={formatarStatusPesquisa(
                            pesquisaLocacao.status,
                          )}
                        />
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-amber-800">
                      O cálculo registra uma pesquisa de locação, mas ela não foi localizada entre as pesquisas desta avaliação.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Determinação do valor locativo mensal
                </h3>

                <div className="mt-3 grid gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Área adotada
                    </p>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                      {formatarDecimal(
                        calculoValorLocativo.areaAdotada,
                        "m²",
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Valor unitário locativo
                    </p>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                      {calculoValorLocativo.valorUnitarioReferencia
                        ? `${formatarMoeda(
                            calculoValorLocativo.valorUnitarioReferencia,
                          )}/m²/mês`
                        : "Não informado"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                      Valor locativo mensal
                    </p>

                    <p className="mt-2 text-xl font-bold text-emerald-950">
                      {formatarMoeda(
                        calculoValorLocativo.valorAdotado ??
                          calculoValorLocativo.valorLocativoCalculado,
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
                  <p className="text-sm text-blue-900">
                    <strong>Memória:</strong>{" "}
                    {formatarDecimal(
                      calculoValorLocativo.areaAdotada,
                      "m²",
                    )}{" "}
                    ×{" "}
                    {calculoValorLocativo.valorUnitarioReferencia
                      ? `${formatarMoeda(
                          calculoValorLocativo.valorUnitarioReferencia,
                        )}/m²/mês`
                      : "valor unitário não informado"}
                    {" = "}
                    <strong>
                      {formatarMoeda(
                        calculoValorLocativo.valorLocativoCalculado,
                      )}
                    </strong>
                  </p>
                </div>
              </div>

              {calculoValorLocativo.justificativaAreaAdotada ? (
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                    Justificativa da área adotada
                  </h3>

                  <p className="mt-3 whitespace-pre-wrap rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
                    {calculoValorLocativo.justificativaAreaAdotada}
                  </p>
                </div>
              ) : null}

              {calculoValorLocativo.observacoes ? (
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                    Observações técnicas
                  </h3>

                  <p className="mt-3 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                    {calculoValorLocativo.observacoes}
                  </p>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {ehMetodoInvolutivo &&
        calculoInvolutivo ? (
          <section className="overflow-hidden rounded-xl border border-violet-200 bg-white shadow-sm">
            <div className="border-b border-violet-100 bg-violet-50 px-6 py-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-700">
                Memória técnica
              </p>

              <h2 className="mt-2 text-xl font-bold text-violet-950">
                Método Involutivo
              </h2>

              <p className="mt-2 max-w-4xl text-sm leading-6 text-violet-900">
                Premissas de comercialização e memória do cálculo residual vinculadas a esta avaliação.
              </p>
            </div>

            <div className="space-y-6 p-6">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Pesquisa de mercado utilizada
                </h3>

                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  {pesquisaInvolutivo ? (
                    <>
                      <p className="font-semibold text-slate-900">
                        {pesquisaInvolutivo.codigo}
                        {" — "}
                        {pesquisaInvolutivo.titulo}
                      </p>

                      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <CampoDetalhe
                          titulo="Produto pesquisado"
                          valor={
                            pesquisaInvolutivo.tipologia
                              ? formatarEnum(
                                  pesquisaInvolutivo.tipologia,
                                )
                              : "Não informado"
                          }
                        />

                        <CampoDetalhe
                          titulo="Região"
                          valor={
                            [
                              pesquisaInvolutivo.bairroRegiao,
                              pesquisaInvolutivo.cidade,
                              pesquisaInvolutivo.estado,
                            ]
                              .filter(Boolean)
                              .join(" — ") ||
                            "Não informada"
                          }
                        />

                        <CampoDetalhe
                          titulo="Elementos cadastrados"
                          valor={
                            pesquisaInvolutivo
                              ._count.amostras
                          }
                        />

                        <CampoDetalhe
                          titulo="Status"
                          valor={formatarStatusPesquisa(
                            pesquisaInvolutivo.status,
                          )}
                        />
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-amber-800">
                      O cálculo registra uma pesquisa de mercado, mas ela não foi localizada entre as pesquisas desta avaliação.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Formação da Receita Geral de Vendas
                </h3>

                <div className="mt-3 grid gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Área comercializável
                    </p>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                      {formatarDecimal(
                        calculoInvolutivo.areaComercializavel,
                        "m²",
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Valor unitário de referência
                    </p>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                      {calculoInvolutivo.valorUnitarioReferencia
                        ? `${formatarMoeda(
                            calculoInvolutivo.valorUnitarioReferencia,
                          )}/m²`
                        : "Não informado"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                      Receita Geral de Vendas — VGV
                    </p>

                    <p className="mt-2 text-xl font-bold text-emerald-900">
                      {formatarMoeda(
                        calculoInvolutivo.receitaGeralVendas,
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
                  <p className="text-sm text-blue-900">
                    <strong>Memória:</strong>{" "}
                    {formatarDecimal(
                      calculoInvolutivo.areaComercializavel,
                      "m²",
                    )}{" "}
                    ×{" "}
                    {calculoInvolutivo.valorUnitarioReferencia
                      ? `${formatarMoeda(
                          calculoInvolutivo.valorUnitarioReferencia,
                        )}/m²`
                      : "valor unitário não informado"}
                    {" = "}
                    <strong>
                      {formatarMoeda(
                        calculoInvolutivo.receitaGeralVendas,
                      )}
                    </strong>
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Custos, lucro e resultado residual
                </h3>

                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Custos de urbanização
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarMoeda(
                        calculoInvolutivo.custosUrbanizacao,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Custos de construção
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarMoeda(
                        calculoInvolutivo.custosConstrucao,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Despesas adicionais
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarMoeda(
                        calculoInvolutivo.despesasAdicionais,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Lucro do empreendedor
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarPercentualFator(
                        calculoInvolutivo.lucroEmpreendedor,
                      )}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {valorLucroEmpreendedor !==
                      null
                        ? formatarMoeda(
                            valorLucroEmpreendedor,
                          )
                        : "Valor não calculado"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 sm:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                      Valor residual calculado
                    </p>

                    <p className="mt-1 text-xl font-bold text-blue-950">
                      {formatarMoeda(
                        calculoInvolutivo.valorCalculado,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                      Valor adotado
                    </p>

                    <p className="mt-1 text-xl font-bold text-emerald-950">
                      {formatarMoeda(
                        calculoInvolutivo.valorAdotado,
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {calculoInvolutivo.observacoes ? (
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                    Observações técnicas do cálculo
                  </h3>

                  <p className="mt-3 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                    {calculoInvolutivo.observacoes}
                  </p>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Descrição e conclusão
          </h2>

          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-slate-700">
                Descrição do imóvel
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                {laudo.descricaoImovel || "Não informada."}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-sm font-semibold text-slate-700">
                Conclusão do laudo
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                {laudo.conclusao || "Não informada."}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-sm font-semibold text-slate-700">
                Observações adicionais
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                {laudo.observacoes || "Nenhuma observação informada."}
              </p>
            </div>
          </div>
        </section>

        {laudo.arquivoUrl && (
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">
              Arquivo do laudo
            </h2>

            <a
              href={laudo.arquivoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              Abrir arquivo
            </a>
          </section>
        )}

        <section className="rounded-xl border border-slate-200 bg-slate-50 p-5">
          <div className="grid gap-4 text-xs text-slate-500 sm:grid-cols-2">
            <p>
              Criado em:{" "}
              <span className="font-medium text-slate-700">
                {formatarDataHora(laudo.criadoEm)}
              </span>
            </p>

            <p className="sm:text-right">
              Última atualização:{" "}
              <span className="font-medium text-slate-700">
                {formatarDataHora(laudo.atualizadoEm)}
              </span>
            </p>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}