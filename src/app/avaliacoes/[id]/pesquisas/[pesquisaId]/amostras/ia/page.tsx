import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

import PesquisaAmostrasIa from "./PesquisaAmostrasIa";

type PesquisaInteligentePageProps = {
  params: Promise<{
    id: string;
    pesquisaId: string;
  }>;
};

function formatarDecimal(
  valor:
    | {
        toString(): string;
      }
    | null
    | undefined,
  sufixo = "",
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não informado";
  }

  const numero = Number(
    valor.toString(),
  );

  if (!Number.isFinite(numero)) {
    return "Não informado";
  }

  const texto =
    new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numero);

  return sufixo
    ? `${texto} ${sufixo}`
    : texto;
}

export default async function PesquisaInteligentePage({
  params,
}: PesquisaInteligentePageProps) {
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

      select: {
        id: true,
        codigo: true,
        titulo: true,

        avaliacao: {
          select: {
            id: true,
            codigo: true,
            titulo: true,

            imovel: {
              select: {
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

                quartos: true,
                suites: true,
                banheiros: true,
                vagas: true,
              },
            },
          },
        },
      },
    });

  if (
    !pesquisa ||
    !pesquisa.avaliacao
  ) {
    notFound();
  }

  const avaliacao =
    pesquisa.avaliacao;

  const imovel =
    avaliacao.imovel;

  const pesquisaUrl =
    `/avaliacoes/${avaliacaoId}` +
    `/pesquisas/${pesquisaId}`;

  const endereco = imovel
    ? [
        imovel.logradouro,
        imovel.numero,
        imovel.complemento,
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  return (
    <AppLayout
      title="Pesquisa Inteligente"
      subtitle={`${avaliacao.codigo} — ${avaliacao.titulo}`}
      activeItem="Avaliações"
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <Link
            href={pesquisaUrl}
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            ← Voltar para a pesquisa
          </Link>
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-gradient-to-r from-blue-950 to-blue-800 px-6 py-6 text-white">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-200">
                PERITUS IA
              </span>

              <h1 className="text-2xl font-bold">
                Pesquisa Inteligente de Amostras
              </h1>

              <p className="max-w-3xl text-sm leading-6 text-blue-100">
                Encontre imóveis potencialmente comparáveis
                utilizando as características do imóvel avaliando.
                Os resultados permanecem apenas como candidatos
                até serem selecionados pelo avaliador.
              </p>
            </div>
          </div>

          <div className="p-6">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-slate-900">
                Imóvel avaliando
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Estas informações serão utilizadas como referência
                para localizar possíveis amostras de mercado.
              </p>
            </div>

            {imovel ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Tipologia
                  </p>

                  <p className="mt-2 font-semibold text-slate-900">
                    {imovel.tipo ??
                      "Não informada"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Localização
                  </p>

                  <p className="mt-2 font-semibold text-slate-900">
                    {[
                      imovel.bairro,
                      imovel.cidade,
                      imovel.estado,
                    ]
                      .filter(Boolean)
                      .join(" — ") ||
                      "Não informada"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Endereço
                  </p>

                  <p className="mt-2 font-semibold text-slate-900">
                    {endereco ||
                      "Não informado"}
                  </p>

                  {imovel.cep && (
                    <p className="mt-1 text-xs text-slate-500">
                      CEP {imovel.cep}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Área do terreno
                  </p>

                  <p className="mt-2 font-semibold text-slate-900">
                    {formatarDecimal(
                      imovel.areaTerreno,
                      "m²",
                    )}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Área construída
                  </p>

                  <p className="mt-2 font-semibold text-slate-900">
                    {formatarDecimal(
                      imovel.areaConstruida,
                      "m²",
                    )}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Área privativa
                  </p>

                  <p className="mt-2 font-semibold text-slate-900">
                    {formatarDecimal(
                      imovel.areaPrivativa,
                      "m²",
                    )}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Quartos
                  </p>

                  <p className="mt-2 font-semibold text-slate-900">
                    {imovel.quartos ??
                      "Não informado"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Suítes
                  </p>

                  <p className="mt-2 font-semibold text-slate-900">
                    {imovel.suites ??
                      "Não informado"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Banheiros
                  </p>

                  <p className="mt-2 font-semibold text-slate-900">
                    {imovel.banheiros ??
                      "Não informado"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Vagas
                  </p>

                  <p className="mt-2 font-semibold text-slate-900">
                    {imovel.vagas ??
                      "Não informado"}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                O imóvel avaliando não foi encontrado.
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <PesquisaAmostrasIa
            avaliacaoId={avaliacaoId}
            pesquisaId={pesquisaId}
          />
        </section>
      </div>
    </AppLayout>
  );
}