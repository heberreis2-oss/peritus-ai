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
    className: "border-slate-200 bg-slate-100 text-slate-700",
  },
  EM_ANDAMENTO: {
    label: "Em andamento",
    className: "border-blue-200 bg-blue-50 text-blue-700",
  },
  EM_REVISAO: {
    label: "Em revisão",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  CONCLUIDA: {
    label: "Concluída",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  CANCELADA: {
    label: "Cancelada",
    className: "border-red-200 bg-red-50 text-red-700",
  },
};

function formatarData(data: Date | null) {
  if (!data) return "Não informada";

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
  if (!valor) return "Não informado";

  const numero = Number(valor.toString());

  if (Number.isNaN(numero)) return "Não informado";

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

  const segundaLinha = [imovel.bairro, imovel.cidade, imovel.estado]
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
    valor === null || valor === undefined || valor === ""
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

function CardResumo({
  titulo,
  valor,
  descricao,
  href,
  linkLabel,
}: {
  titulo: string;
  valor: string | number;
  descricao: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{titulo}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{valor}</p>
      <p className="mt-2 text-sm leading-6 text-slate-500">{descricao}</p>
      <Link
        href={href}
        className="mt-4 inline-flex text-sm font-semibold text-blue-700 transition hover:text-blue-800"
      >
        {linkLabel} →
      </Link>
    </div>
  );
}

export default async function AvaliacaoDetalhesPage({
  params,
}: AvaliacaoDetalhesPageProps) {
  const { id } = await params;

  const avaliacao = await prisma.avaliacao.findUnique({
    where: { id },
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
        orderBy: { criadoEm: "desc" },
        take: 1,
      },
      _count: {
        select: {
          pesquisas: true,
          laudos: true,
          vistorias: true,
        },
      },
    },
  });

  if (!avaliacao) notFound();

  const status = statusConfig[avaliacao.status] ?? {
    label: avaliacao.status,
    className: "border-slate-200 bg-slate-100 text-slate-700",
  };

  const enderecoImovel = avaliacao.imovel
    ? montarEnderecoImovel(avaliacao.imovel)
    : "";

  const ultimaVistoria = avaliacao.vistorias[0] ?? null;

  return (
    <AppLayout
      title="Detalhes da Avaliação"
      subtitle={`${avaliacao.codigo} — ${avaliacao.titulo}`}
      activeItem="Avaliações"
    >
      <div className="space-y-6">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-5">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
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
                </div>

                <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                  {avaliacao.titulo}
                </h2>

                <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                  {finalidadeLabels[avaliacao.finalidade] ??
                    avaliacao.finalidade}
                  {avaliacao.imovel?.titulo
                    ? ` • ${avaliacao.imovel.titulo}`
                    : ""}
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
          </div>

          <div className="grid gap-px bg-slate-200 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Valor avaliado
              </p>
              <p className="mt-2 text-lg font-bold text-slate-900">
                {formatarMoeda(avaliacao.valorAvaliado)}
              </p>
            </div>

            <div className="bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Referência
              </p>
              <p className="mt-2 text-lg font-bold text-slate-900">
                {formatarData(avaliacao.dataReferencia)}
              </p>
            </div>

            <div className="bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Vistoria
              </p>
              <p className="mt-2 text-lg font-bold text-slate-900">
                {formatarData(avaliacao.dataVistoria)}
              </p>
            </div>

            <div className="bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Atualização
              </p>
              <p className="mt-2 text-lg font-bold text-slate-900">
                {formatarDataHora(avaliacao.atualizadoEm)}
              </p>
            </div>
          </div>
        </section>

        <section>
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-slate-900">
              Fluxo da avaliação
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Acesse rapidamente as etapas principais do trabalho técnico.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <CardResumo
              titulo="Vistorias"
              valor={avaliacao._count.vistorias}
              descricao={
                ultimaVistoria
                  ? `Última registrada em ${formatarDataHora(
                      ultimaVistoria.criadoEm,
                    )}.`
                  : "Nenhuma vistoria registrada nesta avaliação."
              }
              href={`/avaliacoes/${avaliacao.id}/vistorias`}
              linkLabel="Abrir vistorias"
            />

            <CardResumo
              titulo="Pesquisas de mercado"
              valor={avaliacao._count.pesquisas}
              descricao="Elementos comparativos e dados utilizados na fundamentação."
              href={`/avaliacoes/${avaliacao.id}/pesquisas`}
              linkLabel="Abrir pesquisas"
            />

            <CardResumo
              titulo="Laudos"
              valor={avaliacao._count.laudos}
              descricao="Documentos técnicos produzidos a partir desta avaliação."
              href={`/avaliacoes/${avaliacao.id}/laudos`}
              linkLabel="Abrir laudos"
            />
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
                      valor={avaliacao.imovel.tipo}
                    />
                    <CampoDetalhe
                      label="Endereço"
                      valor={enderecoImovel || "Não informado"}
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
                  valor={avaliacao.grauFundamentacao}
                />
                <CampoDetalhe
                  label="Grau de precisão"
                  valor={avaliacao.grauPrecisao}
                />
                <CampoDetalhe
                  label="Responsável técnico"
                  valor={avaliacao.responsavelTecnico}
                />
                <CampoDetalhe
                  label="Registro profissional"
                  valor={avaliacao.registroProfissional}
                />
                <CampoDetalhe
                  label="Valor por m²"
                  valor={formatarMoeda(avaliacao.valorMetroQuadrado)}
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
              <h3 className="text-lg font-semibold text-slate-900">
                Próximas ações
              </h3>

              <div className="mt-5 space-y-3">
                <Link
                  href={`/avaliacoes/${avaliacao.id}/vistorias/nova`}
                  className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800 transition hover:bg-blue-100"
                >
                  Registrar nova vistoria
                  <span aria-hidden="true">→</span>
                </Link>

                <Link
                  href={`/avaliacoes/${avaliacao.id}/pesquisas`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Gerenciar pesquisas
                  <span aria-hidden="true">→</span>
                </Link>

                <Link
                  href={`/avaliacoes/${avaliacao.id}/laudos`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Gerenciar laudos
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </section>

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
                      valor={avaliacao.cliente.cpfCnpj}
                    />
                    <CampoDetalhe
                      label="E-mail"
                      valor={avaliacao.cliente.email}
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
                <CampoDetalhe label="Código" valor={avaliacao.codigo} />
                <CampoDetalhe
                  label="Finalidade"
                  valor={
                    finalidadeLabels[avaliacao.finalidade] ??
                    avaliacao.finalidade
                  }
                />
                <CampoDetalhe label="Status" valor={status.label} />
                <CampoDetalhe
                  label="Criada em"
                  valor={formatarDataHora(avaliacao.criadoEm)}
                />
              </dl>
            </section>
          </aside>
        </div>
      </div>
    </AppLayout>
  );
}