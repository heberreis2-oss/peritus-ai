import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import { obterPendenciasEmissaoLaudo } from "@/lib/laudos/validarEmissaoLaudo";

type AvaliacaoDetalhesPageProps = {
  params: Promise<{
    id: string;
  }>;

  searchParams: Promise<{
    dadosJudiciais?: string;
  }>;
};

type EtapaStatus =
  | "CONCLUIDA"
  | "PRONTA_EMISSAO"
  | "EM_ANDAMENTO"
  | "NAO_INICIADA";

type Etapa = {
  id: string;
  titulo: string;
  descricao: string;
  status: EtapaStatus;
  href: string;
  acao: string;
  detalhes?: string;
  orientacao?: string;
  pendencias?: string[];
};

const naturezaTrabalhoLabels: Record<string, string> = {
  EXTRAJUDICIAL: "Extrajudicial / Particular",
  JUDICIAL: "Judicial",
};

const finalidadeLabels: Record<string, string> = {
  COMPRA_VENDA: "Compra e venda",
  LOCACAO: "Locação",
  FINANCIAMENTO: "Financiamento",
  GARANTIA: "Garantia",
  JUDICIAL: "Judicial",
  INVENTARIO: "Inventário",
  DESAPROPRIACAO: "Desapropriação",
  OUTRA: "Outra",
};

const tipoImovelLabels: Record<string, string> = {
  APARTAMENTO: "Apartamento",
  CASA: "Casa",
  TERRENO: "Terreno",
  SALA_COMERCIAL: "Sala comercial",
  LOJA: "Loja",
  GALPAO: "Galpão",
  PREDIO: "Prédio",
  RURAL: "Rural",
  OUTRO: "Outro",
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
    className:
      "border-slate-200 bg-slate-100 text-slate-700",
  },
  EM_ANDAMENTO: {
    label: "Em andamento",
    className:
      "border-blue-200 bg-blue-50 text-blue-700",
  },
  EM_REVISAO: {
    label: "Em revisão",
    className:
      "border-amber-200 bg-amber-50 text-amber-700",
  },
  CONCLUIDA: {
    label: "Concluída",
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  CANCELADA: {
    label: "Cancelada",
    className:
      "border-red-200 bg-red-50 text-red-700",
  },
};

const etapaStatusConfig: Record<
  EtapaStatus,
  {
    label: string;
    badgeClassName: string;
    markerClassName: string;
    marker: string;
  }
> = {
  CONCLUIDA: {
    label: "Concluída",
    badgeClassName:
      "border-emerald-200 bg-emerald-50 text-emerald-700",
    markerClassName:
      "border-emerald-600 bg-emerald-600 text-white",
    marker: "✓",
  },
  PRONTA_EMISSAO: {
    label: "Pronto para emissão",
    badgeClassName:
      "border-emerald-200 bg-emerald-50 text-emerald-700",
    markerClassName:
      "border-emerald-600 bg-emerald-600 text-white",
    marker: "✓",
  },
  EM_ANDAMENTO: {
    label: "Em andamento",
    badgeClassName:
      "border-blue-200 bg-blue-50 text-blue-700",
    markerClassName:
      "border-blue-600 bg-blue-600 text-white",
    marker: "→",
  },
  NAO_INICIADA: {
    label: "Não iniciada",
    badgeClassName:
      "border-slate-200 bg-slate-50 text-slate-600",
    markerClassName:
      "border-slate-300 bg-white text-slate-400",
    marker: "○",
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

function formatarMoeda(
  valor:
    | {
        toString(): string;
      }
    | null,
) {
  if (!valor) {
    return "Não informado";
  }

  const numero = Number(valor.toString());

  if (Number.isNaN(numero)) {
    return "Não informado";
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(numero);
}

function montarEnderecoImovel(imovel: {
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
  cep: string | null;
}) {
  const primeiraLinha = [
    imovel.logradouro,
    imovel.numero,
    imovel.complemento,
  ]
    .filter(Boolean)
    .join(", ");

  const segundaLinha = [
    imovel.bairro,
    imovel.cidade,
    imovel.estado,
  ]
    .filter(Boolean)
    .join(" - ");

  return [
    primeiraLinha,
    segundaLinha,
    imovel.cep ? `CEP ${imovel.cep}` : null,
  ]
    .filter(Boolean)
    .join(" • ");
}

function CampoDetalhe({
  label,
  valor,
}: {
  label: string;
  valor: string | number | null | undefined;
}) {
  const valorExibido =
    valor === null ||
    valor === undefined ||
    valor === ""
      ? "Não informado"
      : String(valor);

  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </dt>

      <dd className="mt-1 whitespace-pre-line text-sm font-medium text-slate-900">
        {valorExibido}
      </dd>
    </div>
  );
}

function CardEtapa({
  etapa,
  numero,
}: {
  etapa: Etapa;
  numero: number;
}) {
  const configuracao =
    etapaStatusConfig[etapa.status];

  const destaque =
    etapa.status === "EM_ANDAMENTO" ||
    etapa.status === "PRONTA_EMISSAO";

  return (
    <article
      className={`relative rounded-xl border bg-white p-5 shadow-sm transition ${
        destaque
          ? "border-blue-300 ring-2 ring-blue-100"
          : "border-slate-200"
      }`}
    >
      <div className="flex items-start gap-4">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${configuracao.markerClassName}`}
          aria-hidden="true"
        >
          {etapa.status === "NAO_INICIADA"
            ? numero
            : configuracao.marker}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-semibold text-slate-900">
              {etapa.titulo}
            </h4>

            <span
              className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${configuracao.badgeClassName}`}
            >
              {configuracao.label}
            </span>
          </div>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {etapa.descricao}
          </p>

          {etapa.detalhes ? (
            <p className="mt-2 text-xs font-medium text-slate-600">
              {etapa.detalhes}
            </p>
          ) : null}

          {etapa.orientacao ? (
            <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium leading-5 text-blue-800">
              {etapa.orientacao}
            </p>
          ) : null}

          {etapa.pendencias?.length ? (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
              <p className="text-xs font-bold text-amber-900">
                Para concluir esta etapa:
              </p>
              <ul className="mt-1.5 space-y-1 text-xs leading-5 text-amber-900">
                {etapa.pendencias.slice(0, 3).map((pendencia) => (
                  <li key={pendencia}>• {pendencia}</li>
                ))}
              </ul>
              {etapa.pendencias.length > 3 ? (
                <p className="mt-1.5 text-xs font-semibold text-amber-800">
                  + {etapa.pendencias.length - 3} outra(s) pendência(s)
                </p>
              ) : null}
            </div>
          ) : null}

          <Link
            href={etapa.href}
            className={`mt-4 inline-flex items-center text-sm font-semibold transition ${
              etapa.status === "PRONTA_EMISSAO"
                ? "text-emerald-700 hover:text-emerald-900"
                : destaque
                  ? "text-blue-700 hover:text-blue-900"
                  : "text-slate-700 hover:text-blue-700"
            }`}
          >
            {etapa.acao} →
          </Link>
        </div>
      </div>
    </article>
  );
}

export const dynamic = "force-dynamic";

export default async function AvaliacaoDetalhesPage({
  params,
  searchParams,
}: AvaliacaoDetalhesPageProps) {
  await exigirSessaoPagina();

  const { id } = await params;

  const {
    dadosJudiciais,
  } = await searchParams;

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id,
      },
      include: {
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
          },
        },
        vistorias: {
          where: {
            status: {
              not: "CANCELADA",
            },
          },
          orderBy: {
            criadoEm: "desc",
          },
          select: {
            id: true,
            status: true,
            criadoEm: true,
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
          orderBy: {
            criadoEm: "desc",
          },
          select: {
            id: true,
            status: true,
            _count: {
              select: {
                amostras: true,
              },
            },
          },
        },
        laudos: {
          where: {
            status: {
              not: "CANCELADO",
            },
          },
          orderBy: {
            criadoEm: "desc",
          },
          select: {
            id: true,
            status: true,
          },
        },
        calculoQuantificacaoCusto: {
          select: {
            id: true,
            valorCalculado: true,
            valorAdotado: true,
          },
        },
        movimentacoes: {
          where: {
            status: {
              not: "CANCELADO",
            },
          },
          orderBy: {
            criadoEm: "desc",
          },
          select: {
            id: true,
            tipo: true,
            status: true,
            valor: true,
          },
        },
      },
    });

  if (!avaliacao) {
    notFound();
  }

  const ehJudicial =
    avaliacao.naturezaTrabalho === "JUDICIAL";

  const enderecoImovel =
    avaliacao.imovel
      ? montarEnderecoImovel(
          avaliacao.imovel,
        )
      : "";

  const ultimaVistoria =
    avaliacao.vistorias[0] ?? null;

  const ultimaPesquisa =
    avaliacao.pesquisas[0] ?? null;

  const ultimoLaudo =
    avaliacao.laudos[0] ?? null;

  const pendenciasDadosBasicos = [
    !avaliacao.titulo ? "Informe o título da avaliação." : null,
    !avaliacao.finalidade ? "Informe a finalidade do trabalho." : null,
    !avaliacao.clienteId ? "Vincule o cliente solicitante." : null,
    !avaliacao.imovelId ? "Vincule o imóvel avaliando." : null,
  ].filter((item): item is string => Boolean(item));

  const temDadosBasicos = pendenciasDadosBasicos.length === 0;

  const vistoriaConcluida =
    avaliacao.vistorias.some(
      (vistoria) => vistoria.status === "REALIZADA",
    );

  const vistoriaIniciada =
    avaliacao.vistorias.length > 0;

  const pesquisaConcluida =
    avaliacao.pesquisas.some(
      (pesquisa) =>
        pesquisa.status === "CONCLUIDA",
    );

  const pesquisaIniciada =
    avaliacao.pesquisas.length > 0;

  const laudoConcluido =
    avaliacao.laudos.some(
      (laudo) =>
        laudo.status === "CONCLUIDO",
    );

  const laudoIniciado =
    avaliacao.laudos.length > 0;

  const quantidadeFotos =
    avaliacao.vistorias.reduce(
      (total, vistoria) =>
        total + vistoria._count.fotos,
      0,
    );

  const quantidadeAmostras =
    avaliacao.pesquisas.reduce(
      (total, pesquisa) =>
        total + pesquisa._count.amostras,
      0,
    );

  const metodoNormalizado =
    avaliacao.metodoAvaliacao
      ?.trim()
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") ?? "";

  const usaQuantificacaoCusto =
    metodoNormalizado.includes("QUANTIFICACAO") ||
    metodoNormalizado.includes("CUSTO");

  const usaInvolutivo =
    metodoNormalizado.includes("INVOLUTIVO");

  const exigePesquisaMercado =
    !usaQuantificacaoCusto;

  const calculoQuantificacaoConcluido =
    Boolean(
      avaliacao.calculoQuantificacaoCusto &&
        (avaliacao.calculoQuantificacaoCusto.valorAdotado !== null ||
          avaliacao.calculoQuantificacaoCusto.valorCalculado !== null),
    );

  const resultadoConcluido =
    usaQuantificacaoCusto
      ? calculoQuantificacaoConcluido
      : avaliacao.valorAvaliado !== null;

  const pesquisaObrigatoriaConcluida =
    !exigePesquisaMercado ||
    (pesquisaConcluida && quantidadeAmostras >= 1);

  const pendenciasVistoria = [
    !vistoriaIniciada ? "Inicie a vistoria do imóvel." : null,
    vistoriaIniciada && !vistoriaConcluida
      ? "Finalize a vistoria para registrar sua conclusão."
      : null,
    quantidadeFotos < 1 ? "Adicione pelo menos uma fotografia." : null,
  ].filter((item): item is string => Boolean(item));

  const pendenciasPesquisa = exigePesquisaMercado
    ? [
        !pesquisaIniciada ? "Inicie a pesquisa de mercado." : null,
        quantidadeAmostras < 1 ? "Cadastre pelo menos uma amostra." : null,
        pesquisaIniciada && !pesquisaConcluida
          ? "Revise as amostras e conclua a pesquisa."
          : null,
      ].filter((item): item is string => Boolean(item))
    : [];

  const pendenciasResultado = [
    !resultadoConcluido ? "Calcule e confira o resultado da avaliação." : null,
    avaliacao.valorAvaliado === null ? "Defina o valor final adotado." : null,
  ].filter((item): item is string => Boolean(item));

  const pendenciasEmissao =
    laudoIniciado && !laudoConcluido
      ? await obterPendenciasEmissaoLaudo(avaliacao.id)
      : [];

  const laudoProntoParaEmissao =
    laudoIniciado &&
    !laudoConcluido &&
    vistoriaConcluida &&
    quantidadeFotos >= 1 &&
    pesquisaObrigatoriaConcluida &&
    resultadoConcluido &&
    avaliacao.valorAvaliado !== null &&
    Boolean(avaliacao.responsavelTecnico) &&
    Boolean(avaliacao.registroProfissional) &&
    pendenciasEmissao.length === 0;


  const financeiroConcluido =
    avaliacao.movimentacoes.some(
      (movimentacao) =>
        movimentacao.status === "PAGO",
    );

  const financeiroIniciado =
    avaliacao.movimentacoes.length > 0;

  const receitaTotal =
    avaliacao.movimentacoes
      .filter(
        (movimentacao) =>
          movimentacao.tipo === "RECEITA",
      )
      .reduce(
        (total, movimentacao) =>
          total + Number(movimentacao.valor),
        0,
      );

  const etapasCatalogo: Etapa[] = [
    {
      id: "dados",
      titulo: "Dados da avaliação",
      descricao:
        "Cliente, imóvel e informações técnicas principais.",
      status: temDadosBasicos
        ? "CONCLUIDA"
        : "EM_ANDAMENTO",
      href: `/avaliacoes/${avaliacao.id}/editar`,
      acao: temDadosBasicos
        ? "Revisar dados"
        : "Completar dados",
      detalhes:
        avaliacao.cliente && avaliacao.imovel
          ? `${avaliacao.cliente.nome} • ${avaliacao.imovel.titulo}`
          : undefined,
      orientacao: temDadosBasicos
        ? "Confira os dados antes de iniciar a coleta técnica."
        : "Complete a identificação do trabalho para avançar com segurança.",
      pendencias: pendenciasDadosBasicos,
    },
    {
      id: "vistoria",
      titulo: "Vistoria",
      descricao:
        "Inspeção técnica, ambientes, registros e fotografias do imóvel.",
      status: vistoriaConcluida
        ? "CONCLUIDA"
        : vistoriaIniciada
          ? "EM_ANDAMENTO"
          : "NAO_INICIADA",
      href: vistoriaIniciada
        ? `/avaliacoes/${avaliacao.id}/vistorias`
        : `/avaliacoes/${avaliacao.id}/vistorias/nova`,
      acao: vistoriaConcluida
        ? "Abrir vistoria"
        : vistoriaIniciada
          ? "Continuar vistoria"
          : "Iniciar vistoria",
      detalhes: ultimaVistoria
        ? `Último registro em ${formatarDataHora(
            ultimaVistoria.criadoEm,
          )}`
        : undefined,
      orientacao:
        "Registre o que foi efetivamente observado no imóvel e finalize a vistoria ao terminar.",
      pendencias: vistoriaConcluida && quantidadeFotos >= 1
        ? []
        : pendenciasVistoria,
    },
    {
      id: "pesquisa",
      titulo: "Pesquisa de mercado",
      descricao:
        "Elementos comparativos, amostras e fundamentação mercadológica.",
      status: pesquisaObrigatoriaConcluida
        ? "CONCLUIDA"
        : pesquisaIniciada
          ? "EM_ANDAMENTO"
          : "NAO_INICIADA",
      href: `/avaliacoes/${avaliacao.id}/pesquisas`,
      acao: pesquisaConcluida
        ? "Abrir pesquisa"
        : pesquisaIniciada
          ? "Continuar pesquisa"
          : "Iniciar pesquisa",
      detalhes: ultimaPesquisa
        ? `${ultimaPesquisa._count.amostras} ${
            ultimaPesquisa._count.amostras === 1
              ? "amostra cadastrada"
              : "amostras cadastradas"
          }`
        : undefined,
      orientacao:
        "Cadastre fontes rastreáveis, confira as amostras e só então conclua a pesquisa.",
      pendencias: pesquisaObrigatoriaConcluida ? [] : pendenciasPesquisa,
    },
    {
      id: "resultado",
      titulo: "Cálculos e resultado",
      descricao: usaQuantificacaoCusto
        ? "Conferência da memória de cálculo e do valor obtido pela Quantificação do Custo."
        : "Conferência do valor calculado e da conclusão técnica da avaliação.",
      status: resultadoConcluido
        ? "CONCLUIDA"
        : "NAO_INICIADA",
      href: `/avaliacoes/${avaliacao.id}/resultado`,
      acao: resultadoConcluido
        ? "Ver resultado"
        : "Calcular resultado",
      detalhes: resultadoConcluido
        ? `Valor avaliado: ${formatarMoeda(avaliacao.valorAvaliado)}`
        : undefined,
      orientacao:
        "Revise a memória de cálculo e registre expressamente o valor final adotado.",
      pendencias: resultadoConcluido && avaliacao.valorAvaliado !== null
        ? []
        : pendenciasResultado,
    },
    {
      id: "laudo",
      titulo: "Laudo",
      descricao:
        "Elaboração, revisão e conclusão do documento técnico.",
      status: laudoConcluido
        ? "CONCLUIDA"
        : laudoProntoParaEmissao
          ? "PRONTA_EMISSAO"
          : laudoIniciado
            ? "EM_ANDAMENTO"
            : "NAO_INICIADA",
      href: laudoIniciado
        ? `/laudos/${avaliacao.laudos[0].id}`
        : `/laudos/novo?avaliacaoId=${avaliacao.id}`,
      acao: laudoConcluido
        ? "Visualizar laudo"
        : laudoProntoParaEmissao
          ? "Emitir laudo"
          : laudoIniciado
            ? "Continuar laudo"
            : "Gerar laudo",
      detalhes: ultimoLaudo
        ? laudoConcluido
          ? "Laudo oficial concluído"
          : laudoProntoParaEmissao
            ? "Todas as verificações foram concluídas"
            : `Status atual: ${
                ultimoLaudo.status === "EM_ELABORACAO"
                  ? "Em elaboração"
                  : ultimoLaudo.status === "REVISAO"
                    ? "Em revisão"
                    : "Rascunho"
              }`
        : undefined,
      orientacao: laudoConcluido
        ? "O PDF oficial está preservado. Qualquer alteração deve gerar uma nova versão."
        : "Revise todas as informações e pendências antes da emissão oficial.",
      pendencias: laudoConcluido
        ? []
        : laudoIniciado
          ? pendenciasEmissao
          : ["Gere o rascunho do laudo para iniciar a revisão."],
    },
    {
      id: "financeiro",
      titulo: "Financeiro",
      descricao:
        "Honorários, recebimentos e despesas relacionados ao trabalho.",
      status: financeiroConcluido
        ? "CONCLUIDA"
        : financeiroIniciado
          ? "EM_ANDAMENTO"
          : "NAO_INICIADA",
      href: financeiroIniciado
        ? `/financeiro?q=${encodeURIComponent(
            avaliacao.codigo,
          )}`
        : "/financeiro/nova",
      acao: financeiroConcluido
        ? "Ver financeiro"
        : financeiroIniciado
          ? "Continuar financeiro"
          : "Registrar honorários",
      detalhes:
        receitaTotal > 0
          ? `Receitas registradas: ${new Intl.NumberFormat(
              "pt-BR",
              {
                style: "currency",
                currency: "BRL",
              },
            ).format(receitaTotal)}`
          : undefined,
      orientacao:
        "Controle administrativo: o financeiro não bloqueia o cálculo nem a emissão técnica do laudo.",
    },
  ];

  const etapasBase = etapasCatalogo.filter(
    (etapa) =>
      etapa.id !== "pesquisa" ||
      exigePesquisaMercado ||
      usaInvolutivo,
  );

  const indicePrimeiraPendente =
    etapasBase.findIndex(
      (etapa) =>
        etapa.status !== "CONCLUIDA",
    );

  const indiceEtapaAtual =
    indicePrimeiraPendente === -1
      ? etapasBase.length - 1
      : indicePrimeiraPendente;

  const etapas = etapasBase.map(
    (etapa, indice) => {
      if (
        indice === indiceEtapaAtual &&
        etapa.status === "NAO_INICIADA"
      ) {
        return {
          ...etapa,
          status: "EM_ANDAMENTO" as const,
        };
      }

      return etapa;
    },
  );

  const etapasConcluidas =
    etapas.filter(
      (etapa) =>
        etapa.status === "CONCLUIDA",
    ).length;

  const progresso = Math.round(
    (etapasConcluidas / etapas.length) * 100,
  );

  const proximaEtapa =
    etapas.find(
      (etapa) =>
        etapa.status === "PRONTA_EMISSAO",
    ) ??
    etapas.find(
      (etapa) =>
        etapa.status === "EM_ANDAMENTO",
    ) ??
    etapas.find(
      (etapa) =>
        etapa.status === "NAO_INICIADA",
    ) ??
    null;

  const avaliacaoFinalizada =
    etapasConcluidas === etapas.length;

  /*
   * O status exibido no Centro da Avaliação
   * deve refletir o estado real do fluxo.
   *
   * Antes, a tela usava duas fontes diferentes:
   * - avaliacao.status para o badge superior;
   * - etapasConcluidas para "Avaliação concluída".
   *
   * Isso permitia exibir simultaneamente
   * "Em andamento" e "Avaliação concluída".
   *
   * CANCELADA continua tendo prioridade.
   */
  const statusEfetivoChave =
    avaliacao.status === "CANCELADA"
      ? "CANCELADA"
      : avaliacaoFinalizada
        ? "CONCLUIDA"
        : avaliacao.status === "CONCLUIDA"
          ? "EM_ANDAMENTO"
          : avaliacao.status;

  const status =
    statusConfig[statusEfetivoChave] ?? {
      label: statusEfetivoChave,
      className:
        "border-slate-200 bg-slate-100 text-slate-700",
    };

  const etapaAtualTexto =
    avaliacaoFinalizada
      ? "Todas as etapas foram concluídas."
      : proximaEtapa?.status === "PRONTA_EMISSAO"
        ? "O laudo está pronto para emissão oficial."
        : proximaEtapa
          ? `Próxima etapa: ${proximaEtapa.titulo}.`
          : "Continue preenchendo a avaliação.";

  return (
    <AppLayout
      title="Centro da Avaliação"
      subtitle={`${avaliacao.codigo} — ${avaliacao.titulo}`}
      activeItem="Avaliações"
    >
      <div className="space-y-6">
        {dadosJudiciais === "salvos" ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-800">
            Dados judiciais preenchidos com sucesso.
          </div>
        ) : null}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-6">
            <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm font-semibold text-blue-700">
                    {avaliacao.codigo}
                  </span>

                  <span
                    className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${status.className}`}
                  >
                    {status.label}
                  </span>

                  <span
                    className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
                      ehJudicial
                        ? "border-violet-200 bg-violet-50 text-violet-700"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    {naturezaTrabalhoLabels[
                      avaliacao.naturezaTrabalho
                    ] ??
                      avaliacao.naturezaTrabalho}
                  </span>
                </div>

                <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                  {avaliacao.titulo}
                </h2>

                <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                  {avaliacao.cliente?.nome ??
                    "Cliente não vinculado"}
                  {" • "}
                  {avaliacao.imovel?.titulo ??
                    "Imóvel não vinculado"}
                </p>
              </div>

              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                <Link
                  href="/avaliacoes"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Voltar
                </Link>

                <Link
                  href={`/avaliacoes/${avaliacao.id}/editar`}
                  className="inline-flex items-center justify-center rounded-lg border border-blue-200 bg-blue-50 px-5 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
                >
                  Editar avaliação
                </Link>

                {ehJudicial ? (
                  <Link
                    href={`/avaliacoes/${avaliacao.id}/dados-judiciais`}
                    className="inline-flex items-center justify-center rounded-lg border border-violet-200 bg-violet-50 px-5 py-2.5 text-sm font-semibold text-violet-700 transition hover:bg-violet-100"
                  >
                    Dados Judiciais
                  </Link>
                ) : null}

                {ehJudicial ? (
                  <Link
                    href={`/avaliacoes/${avaliacao.id}/quesitos`}
                    className="inline-flex items-center justify-center rounded-lg border border-violet-200 bg-white px-5 py-2.5 text-sm font-semibold text-violet-700 transition hover:bg-violet-50"
                  >
                    Quesitos e Respostas
                  </Link>
                ) : null}

                {avaliacaoFinalizada ? (
                  <span className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white">
                    Avaliação concluída ✓
                  </span>
                ) : proximaEtapa ? (
                  <Link
                    href={proximaEtapa.href}
                    className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800"
                  >
                    {proximaEtapa.acao} →
                  </Link>
                ) : null}
              </div>
            </div>
          </div>

          <div className="grid gap-px bg-slate-200 sm:grid-cols-2 lg:grid-cols-5">
            <div className="bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Valor avaliado
              </p>

              <p className="mt-2 text-lg font-bold text-slate-900">
                {formatarMoeda(
                  avaliacao.valorAvaliado,
                )}
              </p>
            </div>

            <div className="bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Natureza
              </p>

              <p
                className={`mt-2 text-lg font-bold ${
                  ehJudicial
                    ? "text-violet-700"
                    : "text-slate-900"
                }`}
              >
                {naturezaTrabalhoLabels[
                  avaliacao.naturezaTrabalho
                ] ??
                  avaliacao.naturezaTrabalho}
              </p>
            </div>

            <div className="bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Finalidade
              </p>

              <p className="mt-2 text-lg font-bold text-slate-900">
                {finalidadeLabels[
                  avaliacao.finalidade
                ] ?? avaliacao.finalidade}
              </p>
            </div>

            <div className="bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Referência
              </p>

              <p className="mt-2 text-lg font-bold text-slate-900">
                {formatarData(
                  avaliacao.dataReferencia,
                )}
              </p>
            </div>

            <div className="bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Atualização
              </p>

              <p className="mt-2 text-lg font-bold text-slate-900">
                {formatarDataHora(
                  avaliacao.atualizadoEm,
                )}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">
                Progresso da avaliação
              </p>

              <h3 className="mt-2 text-xl font-bold text-slate-900">
                {etapasConcluidas} de {etapas.length}{" "}
                etapas concluídas
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                {etapaAtualTexto}
              </p>
            </div>

            <div className="text-left lg:text-right">
              <p className="text-4xl font-bold text-blue-700">
                {progresso}%
              </p>

              <p className="mt-1 text-xs font-medium text-slate-500">
                do fluxo concluído
              </p>
            </div>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{
                width: `${progresso}%`,
              }}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progresso}
              aria-label={`Progresso da avaliação: ${progresso}%`}
            />
          </div>
        </section>

        <section>
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-slate-900">
              Etapas da avaliação
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Conclua uma etapa e siga para a próxima sem precisar procurar outros módulos.
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {etapas.map((etapa, indice) => (
              <CardEtapa
                key={etapa.id}
                etapa={etapa}
                numero={indice + 1}
              />
            ))}
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    Imóvel avaliado
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Bem vinculado à avaliação.
                  </p>
                </div>

                {avaliacao.imovel ? (
                  <Link
                    href={`/imoveis/${avaliacao.imovel.id}`}
                    className="text-sm font-semibold text-blue-700 transition hover:text-blue-800"
                  >
                    Ver cadastro do imóvel
                  </Link>
                ) : null}
              </div>

              {avaliacao.imovel ? (
                <div className="mt-6">
                  <p className="text-base font-semibold text-slate-900">
                    {avaliacao.imovel.titulo}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {avaliacao.imovel.codigo}
                  </p>

                  <dl className="mt-6 grid gap-6 sm:grid-cols-2">
                    <CampoDetalhe
                      label="Tipo"
                      valor={
                        tipoImovelLabels[
                          avaliacao.imovel.tipo
                        ] ?? avaliacao.imovel.tipo
                      }
                    />

                    <CampoDetalhe
                      label="Endereço"
                      valor={
                        enderecoImovel ||
                        "Não informado"
                      }
                    />
                  </dl>
                </div>
              ) : (
                <p className="mt-6 text-sm text-slate-500">
                  Nenhum imóvel vinculado a esta avaliação.
                </p>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Dados técnicos
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Critérios, enquadramento e responsabilidade profissional.
                </p>
              </div>

              <dl className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <CampoDetalhe
                  label="Método de avaliação"
                  valor={avaliacao.metodoAvaliacao}
                />

                <CampoDetalhe
                  label="Grau de fundamentação"
                  valor={
                    avaliacao.grauFundamentacao
                  }
                />

                <CampoDetalhe
                  label="Grau de precisão"
                  valor={avaliacao.grauPrecisao}
                />

                <CampoDetalhe
                  label="Responsável técnico"
                  valor={
                    avaliacao.responsavelTecnico
                  }
                />

                <CampoDetalhe
                  label="Registro profissional"
                  valor={
                    avaliacao.registroProfissional
                  }
                />

                <CampoDetalhe
                  label="Valor por m²"
                  valor={formatarMoeda(
                    avaliacao.valorMetroQuadrado,
                  )}
                />
              </dl>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900">
                Observações
              </h3>

              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-700">
                {avaliacao.observacoes ||
                  "Nenhuma observação informada para esta avaliação."}
              </p>
            </section>
          </div>

          <aside className="space-y-6">
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    Cliente
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Solicitante vinculado.
                  </p>
                </div>

                {avaliacao.cliente ? (
                  <Link
                    href={`/clientes/${avaliacao.cliente.id}`}
                    className="text-sm font-semibold text-blue-700 transition hover:text-blue-800"
                  >
                    Ver
                  </Link>
                ) : null}
              </div>

              {avaliacao.cliente ? (
                <div className="mt-5">
                  <p className="font-semibold text-slate-900">
                    {avaliacao.cliente.nome}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {avaliacao.cliente.codigo}
                  </p>

                  <dl className="mt-5 space-y-5">
                    <CampoDetalhe
                      label="CPF/CNPJ"
                      valor={
                        avaliacao.cliente.cpfCnpj
                      }
                    />

                    <CampoDetalhe
                      label="E-mail"
                      valor={
                        avaliacao.cliente.email
                      }
                    />

                    <CampoDetalhe
                      label="Telefone"
                      valor={
                        avaliacao.cliente.celular ||
                        avaliacao.cliente.telefone
                      }
                    />
                  </dl>
                </div>
              ) : (
                <p className="mt-5 text-sm text-slate-500">
                  Nenhum cliente vinculado.
                </p>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900">
                Identificação
              </h3>

              <dl className="mt-5 space-y-5">
                <CampoDetalhe
                  label="Código"
                  valor={avaliacao.codigo}
                />

                <CampoDetalhe
                  label="Finalidade"
                  valor={
                    finalidadeLabels[
                      avaliacao.finalidade
                    ] ?? avaliacao.finalidade
                  }
                />

                <CampoDetalhe
                  label="Status"
                  valor={status.label}
                />

                <CampoDetalhe
                  label="Criada em"
                  valor={formatarDataHora(
                    avaliacao.criadoEm,
                  )}
                />
              </dl>
            </section>
          </aside>
        </div>
      </div>
    </AppLayout>
  );
}
