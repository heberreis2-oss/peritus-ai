import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

type MovimentacaoPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const statusLabels: Record<string, string> = {
  PAGO: "Pago",
  PENDENTE: "Pendente",
  ATRASADO: "Atrasado",
  CANCELADO: "Cancelado",
};

const tipoLabels: Record<string, string> = {
  RECEITA: "Receita",
  DESPESA: "Despesa",
};

const categoriaLabels: Record<string, string> = {
  AVALIACAO_IMOBILIARIA: "Avaliação imobiliária",
  PTAM_LAUDO: "PTAM / Laudo",
  VISTORIA: "Vistoria",
  PERICIA_JUDICIAL: "Perícia judicial",
  CONSULTORIA_IMOBILIARIA: "Consultoria imobiliária",
  CORRETAGEM_COMISSAO: "Corretagem / Comissão",
  REEMBOLSO: "Reembolso",
  OUTRAS_RECEITAS: "Outras receitas",
  DESLOCAMENTO_COMBUSTIVEL: "Deslocamento / Combustível",
  PEDAGIO_ESTACIONAMENTO: "Pedágio / Estacionamento",
  SOFTWARE_ASSINATURAS: "Software / Assinaturas",
  MARKETING_PUBLICIDADE: "Marketing / Publicidade",
  IMPOSTOS_TAXAS: "Impostos / Taxas",
  CARTORIO_CERTIDOES: "Cartório / Certidões",
  SERVICOS_TERCEIROS: "Serviços de terceiros",
  EQUIPAMENTOS_MATERIAIS: "Equipamentos / Materiais",
  OUTRAS_DESPESAS: "Outras despesas",
};

const formaPagamentoLabels: Record<string, string> = {
  PIX: "Pix",
  BOLETO: "Boleto",
  TRANSFERENCIA_BANCARIA: "Transferência bancária",
  CARTAO: "Cartão",
  DINHEIRO: "Dinheiro",
  OUTRA: "Outra",
};

function formatarMoeda(valor: unknown) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(valor));
}

function formatarData(data: Date | null) {
  if (!data) {
    return "Não informada";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeZone: "UTC",
  }).format(data);
}

export default async function MovimentacaoPage({
  params,
}: MovimentacaoPageProps) {
  await exigirSessaoPagina();

  const { id } = await params;

  const movimentacao =
    await prisma.movimentacaoFinanceira.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        codigo: true,
        tipo: true,
        descricao: true,
        categoria: true,
        valor: true,
        dataVencimento: true,
        dataPagamento: true,
        clienteFornecedor: true,
        formaPagamento: true,
        numeroDocumento: true,
        centroCusto: true,
        observacoes: true,
        status: true,
        avaliacao: {
          select: {
            id: true,
            codigo: true,
            titulo: true,
          },
        },
        cliente: {
          select: {
            nome: true,
          },
        },
      },
    });

  if (!movimentacao) {
    notFound();
  }

  const itens = [
    ["Código", movimentacao.codigo],
    [
      "Tipo",
      tipoLabels[movimentacao.tipo] ??
        movimentacao.tipo,
    ],
    [
      "Categoria",
      movimentacao.categoria
        ? categoriaLabels[
            movimentacao.categoria
          ] ?? movimentacao.categoria
        : "Não informada",
    ],
    [
      "Valor",
      formatarMoeda(movimentacao.valor),
    ],
    [
      "Status",
      statusLabels[movimentacao.status] ??
        movimentacao.status,
    ],
    [
      "Vencimento",
      formatarData(
        movimentacao.dataVencimento,
      ),
    ],
    [
      "Pagamento",
      formatarData(
        movimentacao.dataPagamento,
      ),
    ],
    [
      "Cliente ou fornecedor",
      movimentacao.clienteFornecedor ??
        movimentacao.cliente?.nome ??
        "Não informado",
    ],
    [
      "Forma de pagamento",
      movimentacao.formaPagamento
        ? formaPagamentoLabels[
            movimentacao.formaPagamento
          ] ?? movimentacao.formaPagamento
        : "Não informada",
    ],
    [
      "Número do documento",
      movimentacao.numeroDocumento ??
        "Não informado",
    ],
    [
      "Centro de custo",
      movimentacao.centroCusto ??
        "Não informado",
    ],
  ];

  return (
    <AppLayout
      title="Movimentação Financeira"
      subtitle={`${movimentacao.codigo} — ${movimentacao.descricao}`}
      activeItem="Financeiro"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/financeiro"
            className="text-sm font-semibold text-slate-600 transition hover:text-blue-700"
          >
            ← Voltar para o financeiro
          </Link>

          <Link
            href={`/financeiro/${movimentacao.id}/editar`}
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Editar movimentação
          </Link>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            {movimentacao.descricao}
          </h2>

          {movimentacao.avaliacao ? (
            <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                Avaliação relacionada
              </p>

              <Link
                href={`/avaliacoes/${movimentacao.avaliacao.id}`}
                className="mt-1 block font-semibold text-blue-900 hover:underline"
              >
                {movimentacao.avaliacao.codigo} —{" "}
                {movimentacao.avaliacao.titulo}
              </Link>
            </div>
          ) : null}

          <dl className="mt-6 grid gap-4 md:grid-cols-2">
            {itens.map(([label, valor]) => (
              <div
                key={label}
                className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {label}
                </dt>

                <dd className="mt-1 font-medium text-slate-900">
                  {valor}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 rounded-lg border border-slate-200 px-4 py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Observações
            </p>

            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
              {movimentacao.observacoes ??
                "Nenhuma observação registrada."}
            </p>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}