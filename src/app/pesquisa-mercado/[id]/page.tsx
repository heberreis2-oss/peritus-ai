import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

type PesquisaMercadoDetalhesPageProps = {
  params: Promise<{
    id: string;
  }>;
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

const tipologiaLabels: Record<string, string> = {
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

function formatarData(
  data: Date | null,
) {
  if (!data) {
    return "Não informada";
  }

  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "UTC",
    },
  ).format(data);
}

function formatarDataHora(
  data: Date,
) {
  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    },
  ).format(data);
}

function formatarDecimal(
  valor:
    | {
        toString(): string;
      }
    | null,
  casasDecimais = 2,
) {
  if (!valor) {
    return "Não informado";
  }

  const numero = Number(
    valor.toString(),
  );

  if (Number.isNaN(numero)) {
    return "Não informado";
  }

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

function formatarArea(
  valor:
    | {
        toString(): string;
      }
    | null,
) {
  const valorFormatado =
    formatarDecimal(valor);

  if (
    valorFormatado ===
    "Não informado"
  ) {
    return valorFormatado;
  }

  return `${valorFormatado} m²`;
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

  const numero = Number(
    valor.toString(),
  );

  if (Number.isNaN(numero)) {
    return "Não informado";
  }

  return new Intl.NumberFormat(
    "pt-BR",
    {
      style: "currency",
      currency: "BRL",
    },
  ).format(numero);
}

function montarLocalizacao({
  bairroRegiao,
  cidade,
  estado,
}: {
  bairroRegiao: string | null;
  cidade: string | null;
  estado: string | null;
}) {
  const cidadeEstado = [
    cidade,
    estado,
  ]
    .filter(Boolean)
    .join(" - ");

  return [
    bairroRegiao,
    cidadeEstado,
  ]
    .filter(Boolean)
    .join(" • ");
}

function CampoDetalhe({
  label,
  valor,
}: {
  label: string;
  valor:
    | string
    | number
    | null
    | undefined;
}) {
  const valorExibido =
    valor === null ||
    valor === undefined ||
    valor === ""
      ? "Não informado"
      : String(valor);

  return (
    <div>
      <dt className="text-sm font-medium text-slate-500">
        {label}
      </dt>

      <dd className="mt-1 whitespace-pre-line text-sm font-medium text-slate-900">
        {valorExibido}
      </dd>
    </div>
  );
}

export default async function PesquisaMercadoDetalhesPage({
  params,
}: PesquisaMercadoDetalhesPageProps) {
  await exigirSessaoPagina();

  const { id } = await params;

  const pesquisa =
    await prisma.pesquisaMercado.findUnique({
      where: {
        id,
      },
      include: {
        avaliacao: {
          select: {
            id: true,
            codigo: true,
            titulo: true,
            finalidade: true,
            status: true,
            cliente: {
              select: {
                id: true,
                codigo: true,
                nome: true,
              },
            },
            imovel: {
              select: {
                id: true,
                codigo: true,
                titulo: true,
                tipo: true,
                cidade: true,
                estado: true,
              },
            },
          },
        },
        _count: {
          select: {
            amostras: true,
          },
        },
      },
    });

  if (!pesquisa) {
    notFound();
  }

  const status =
    statusConfig[pesquisa.status] ??
    {
      label: pesquisa.status,
      className:
        "border-slate-200 bg-slate-100 text-slate-700",
    };

  const localizacao =
    montarLocalizacao({
      bairroRegiao:
        pesquisa.bairroRegiao,
      cidade: pesquisa.cidade,
      estado: pesquisa.estado,
    });

  const quantidadeAmostras =
    pesquisa.quantidadeAmostras ??
    pesquisa._count.amostras;

  return (
    <AppLayout
      title="Detalhes da Pesquisa de Mercado"
      subtitle={`${pesquisa.codigo} — ${pesquisa.titulo}`}
      activeItem="Pesquisa de Mercado"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold text-slate-900">
                {pesquisa.titulo}
              </h2>

              <span
                className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${status.className}`}
              >
                {status.label}
              </span>
            </div>

            <p className="mt-2 text-sm text-slate-500">
              Código:{" "}
              <span className="font-semibold text-slate-700">
                {pesquisa.codigo}
              </span>
            </p>
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Link
              href="/pesquisa-mercado"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Voltar
            </Link>

            <Link
              href={`/pesquisa-mercado/${pesquisa.id}/editar`}
              className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              Editar pesquisa
            </Link>
          </div>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Identificação
          </h3>

          <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <CampoDetalhe
              label="Código"
              valor={pesquisa.codigo}
            />

            <CampoDetalhe
              label="Finalidade"
              valor={
                pesquisa.finalidade
                  ? finalidadeLabels[
                      pesquisa.finalidade
                    ] ??
                    pesquisa.finalidade
                  : null
              }
            />

            <CampoDetalhe
              label="Status"
              valor={status.label}
            />

            <CampoDetalhe
              label="Data da pesquisa"
              valor={formatarData(
                pesquisa.dataPesquisa,
              )}
            />

            <CampoDetalhe
              label="Criada em"
              valor={formatarDataHora(
                pesquisa.criadoEm,
              )}
            />

            <CampoDetalhe
              label="Última atualização"
              valor={formatarDataHora(
                pesquisa.atualizadoEm,
              )}
            />
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Avaliação vinculada
          </h3>

          {pesquisa.avaliacao ? (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-base font-semibold text-slate-900">
                    {
                      pesquisa.avaliacao
                        .titulo
                    }
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {
                      pesquisa.avaliacao
                        .codigo
                    }
                  </p>
                </div>

                <Link
                  href={`/avaliacoes/${pesquisa.avaliacao.id}`}
                  className="text-sm font-semibold text-blue-700 transition hover:text-blue-800"
                >
                  Ver avaliação
                </Link>
              </div>

              <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <CampoDetalhe
                  label="Finalidade"
                  valor={
                    finalidadeLabels[
                      pesquisa.avaliacao
                        .finalidade
                    ] ??
                    pesquisa.avaliacao
                      .finalidade
                  }
                />

                <CampoDetalhe
                  label="Cliente"
                  valor={
                    pesquisa.avaliacao
                      .cliente
                      ? `${pesquisa.avaliacao.cliente.codigo} — ${pesquisa.avaliacao.cliente.nome}`
                      : null
                  }
                />

                <CampoDetalhe
                  label="Imóvel"
                  valor={
                    pesquisa.avaliacao
                      .imovel
                      ? `${pesquisa.avaliacao.imovel.codigo} — ${pesquisa.avaliacao.imovel.titulo}`
                      : null
                  }
                />
              </dl>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Nenhuma avaliação vinculada a esta
              pesquisa de mercado.
            </p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Localização e tipologia
          </h3>

          <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <CampoDetalhe
              label="Cidade"
              valor={pesquisa.cidade}
            />

            <CampoDetalhe
              label="Estado"
              valor={pesquisa.estado}
            />

            <CampoDetalhe
              label="Bairro ou região"
              valor={
                pesquisa.bairroRegiao
              }
            />

            <CampoDetalhe
              label="Tipologia"
              valor={
                pesquisa.tipologia
                  ? tipologiaLabels[
                      pesquisa.tipologia
                    ] ??
                    pesquisa.tipologia
                  : null
              }
            />

            <div className="sm:col-span-2">
              <CampoDetalhe
                label="Abrangência"
                valor={localizacao}
              />
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Faixas da pesquisa
          </h3>

          <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <CampoDetalhe
              label="Área mínima"
              valor={formatarArea(
                pesquisa.areaMinima,
              )}
            />

            <CampoDetalhe
              label="Área máxima"
              valor={formatarArea(
                pesquisa.areaMaxima,
              )}
            />

            <CampoDetalhe
              label="Valor mínimo"
              valor={formatarMoeda(
                pesquisa.valorMinimo,
              )}
            />

            <CampoDetalhe
              label="Valor máximo"
              valor={formatarMoeda(
                pesquisa.valorMaximo,
              )}
            />
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Amostras de mercado
          </h3>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
            <p className="text-sm font-medium text-slate-500">
              Quantidade de amostras
            </p>

            <p className="mt-2 text-2xl font-bold text-slate-900">
              {quantidadeAmostras}
            </p>

            {pesquisa.quantidadeAmostras !==
              null &&
              pesquisa.quantidadeAmostras !==
                pesquisa._count
                  .amostras && (
                <p className="mt-2 text-xs text-slate-500">
                  Amostras cadastradas no sistema:{" "}
                  {
                    pesquisa._count
                      .amostras
                  }
                </p>
              )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Observações
          </h3>

          <p className="whitespace-pre-line text-sm leading-6 text-slate-700">
            {pesquisa.observacoes ||
              "Nenhuma observação informada."}
          </p>
        </section>
      </div>
    </AppLayout>
  );
}