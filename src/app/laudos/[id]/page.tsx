import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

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

function formatarEnum(valor: string | null) {
  if (!valor) {
    return "Não informada";
  }

  return valor
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letra) => letra.toUpperCase());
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
      className: "border-slate-200 bg-slate-100 text-slate-700",
    };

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

            {laudo.avaliacao ? (
              <a
                href={`/api/laudo/${laudo.avaliacao.id}/pdf`}
                className="inline-flex items-center justify-center rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                Gerar PDF
              </a>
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

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Dados do laudo
          </h2>

          <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <CampoDetalhe titulo="Tipo" valor={laudo.tipo} />
            <CampoDetalhe
              titulo="Finalidade"
              valor={formatarEnum(laudo.finalidade)}
            />
            <CampoDetalhe
              titulo="Data de emissão"
              valor={formatarData(laudo.dataEmissao)}
            />
            <CampoDetalhe
              titulo="Valor avaliado"
              valor={formatarMoeda(laudo.valorAvaliado)}
            />
            <CampoDetalhe
              titulo="Método de avaliação"
              valor={laudo.metodoAvaliacao ?? "Não informado"}
            />
            <CampoDetalhe
              titulo="Grau de fundamentação"
              valor={laudo.grauFundamentacao ?? "Não informado"}
            />
            <CampoDetalhe
              titulo="Responsável técnico"
              valor={laudo.responsavelTecnico ?? "Não informado"}
            />
            <CampoDetalhe
              titulo="Registro profissional"
              valor={laudo.registroProfissional ?? "Não informado"}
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
                  <CampoDetalhe
                    titulo="Área do terreno"
                    valor={
                      laudo.imovel.areaTerreno
                        ? `${Number(laudo.imovel.areaTerreno).toLocaleString(
                            "pt-BR",
                          )} m²`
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