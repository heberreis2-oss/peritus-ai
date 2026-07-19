import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

type AvaliacaoDetalhesPageProps = {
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

function montarEnderecoImovel(
  imovel: {
    logradouro: string | null;
    numero: string | null;
    complemento: string | null;
    bairro: string | null;
    cidade: string | null;
    estado: string | null;
    cep: string | null;
  },
) {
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
    imovel.cep
      ? `CEP ${imovel.cep}`
      : null,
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

export default async function AvaliacaoDetalhesPage({
  params,
}: AvaliacaoDetalhesPageProps) {
  const { id } = await params;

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
        _count: {
          select: {
            pesquisas: true,
            laudos: true,
          },
        },
      },
    });

  if (!avaliacao) {
    notFound();
  }

  const status =
    statusConfig[avaliacao.status] ??
    {
      label: avaliacao.status,
      className:
        "border-slate-200 bg-slate-100 text-slate-700",
    };

  const enderecoImovel =
    avaliacao.imovel
      ? montarEnderecoImovel(
          avaliacao.imovel,
        )
      : "";

  return (
    <AppLayout
      title="Detalhes da Avaliação"
      subtitle={`${avaliacao.codigo} — ${avaliacao.titulo}`}
      activeItem="Avaliações"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold text-slate-900">
                {avaliacao.titulo}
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
                {avaliacao.codigo}
              </span>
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
              className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              Editar avaliação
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
              valor={avaliacao.codigo}
            />

            <CampoDetalhe
              label="Finalidade"
              valor={
                finalidadeLabels[
                  avaliacao.finalidade
                ] ??
                avaliacao.finalidade
              }
            />

            <CampoDetalhe
              label="Status"
              valor={status.label}
            />

            <CampoDetalhe
              label="Data da vistoria"
              valor={formatarData(
                avaliacao.dataVistoria,
              )}
            />

            <CampoDetalhe
              label="Data de referência"
              valor={formatarData(
                avaliacao.dataReferencia,
              )}
            />

            <CampoDetalhe
              label="Criada em"
              valor={formatarDataHora(
                avaliacao.criadoEm,
              )}
            />
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Cliente
          </h3>

          {avaliacao.cliente ? (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-base font-semibold text-slate-900">
                    {
                      avaliacao.cliente
                        .nome
                    }
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {
                      avaliacao.cliente
                        .codigo
                    }
                  </p>
                </div>

                <Link
                  href={`/clientes/${avaliacao.cliente.id}`}
                  className="text-sm font-semibold text-blue-700 transition hover:text-blue-800"
                >
                  Ver cliente
                </Link>
              </div>

              <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                <CampoDetalhe
                  label="CPF/CNPJ"
                  valor={
                    avaliacao.cliente
                      .cpfCnpj
                  }
                />

                <CampoDetalhe
                  label="E-mail"
                  valor={
                    avaliacao.cliente
                      .email
                  }
                />

                <CampoDetalhe
                  label="Telefone"
                  valor={
                    avaliacao.cliente
                      .telefone
                  }
                />

                <CampoDetalhe
                  label="Celular"
                  valor={
                    avaliacao.cliente
                      .celular
                  }
                />
              </dl>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Nenhum cliente vinculado a esta
              avaliação.
            </p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Imóvel
          </h3>

          {avaliacao.imovel ? (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-base font-semibold text-slate-900">
                    {
                      avaliacao.imovel
                        .titulo
                    }
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {
                      avaliacao.imovel
                        .codigo
                    }
                  </p>
                </div>

                <Link
                  href={`/imoveis/${avaliacao.imovel.id}`}
                  className="text-sm font-semibold text-blue-700 transition hover:text-blue-800"
                >
                  Ver imóvel
                </Link>
              </div>

              <dl className="grid gap-6 sm:grid-cols-2">
                <CampoDetalhe
                  label="Tipo"
                  valor={avaliacao.imovel.tipo}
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
            <p className="text-sm text-slate-500">
              Nenhum imóvel vinculado a esta
              avaliação.
            </p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Valores
          </h3>

          <dl className="grid gap-6 sm:grid-cols-2">
            <CampoDetalhe
              label="Valor avaliado"
              valor={formatarMoeda(
                avaliacao.valorAvaliado,
              )}
            />

            <CampoDetalhe
              label="Valor por metro quadrado"
              valor={formatarMoeda(
                avaliacao.valorMetroQuadrado,
              )}
            />
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Dados técnicos
          </h3>

          <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <CampoDetalhe
              label="Método de avaliação"
              valor={
                avaliacao.metodoAvaliacao
              }
            />

            <CampoDetalhe
              label="Grau de fundamentação"
              valor={
                avaliacao.grauFundamentacao
              }
            />

            <CampoDetalhe
              label="Grau de precisão"
              valor={
                avaliacao.grauPrecisao
              }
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
              label="Última atualização"
              valor={formatarDataHora(
                avaliacao.atualizadoEm,
              )}
            />
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Observações
          </h3>

          <p className="whitespace-pre-line text-sm leading-6 text-slate-700">
            {avaliacao.observacoes ||
              "Nenhuma observação informada."}
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Registros relacionados
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm font-medium text-slate-500">
                Pesquisas de mercado
              </p>

              <p className="mt-2 text-2xl font-bold text-slate-900">
                {
                  avaliacao._count
                    .pesquisas
                }
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm font-medium text-slate-500">
                Laudos
              </p>

              <p className="mt-2 text-2xl font-bold text-slate-900">
                {avaliacao._count.laudos}
              </p>
            </div>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}