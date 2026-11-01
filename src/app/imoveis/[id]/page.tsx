import { exigirSessaoPagina } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";

import AppLayout from "@/components/AppLayout";
import {
  obterLabelStatusImovel,
  obterLabelTipoImovel,
} from "@/data/imoveis";
import { prisma } from "@/lib/prisma";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

function campo(valor?: string | null) {
  return valor && valor.trim() !== ""
    ? valor
    : "Não informado";
}

function numero(valor: unknown, sufixo = "") {
  if (
    valor === null ||
    valor === undefined ||
    valor === ""
  ) {
    return "Não informado";
  }

  const valorNumerico = Number(valor);

  if (Number.isNaN(valorNumerico)) {
    return "Não informado";
  }

  return `${valorNumerico.toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}${sufixo}`;
}

function formatarEnum(valor?: string | null) {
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

export default async function ImovelPage({
  params,
}: Props) {
  await exigirSessaoPagina();

  const { id } = await params;

  const imovel = await prisma.imovel.findUnique({
    where: {
      id,
    },
    include: {
      cliente: {
        select: {
          id: true,
          nome: true,
          codigo: true,
        },
      },
    },
  });

  if (!imovel) {
    notFound();
  }

  return (
    <AppLayout
      title={imovel.titulo}
      subtitle={`Código: ${imovel.codigo}`}
      activeItem="Imóveis"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/imoveis"
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            ← Voltar para imóveis
          </Link>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`/imoveis/${imovel.id}/documentos`}
              className="inline-flex items-center justify-center rounded-lg border border-blue-600 bg-white px-4 py-2.5 font-medium text-blue-600 transition hover:bg-blue-50"
            >
              📄 Documentos do imóvel
            </Link>

            <Link
              href={`/imoveis/${imovel.id}/fotos`}
              className="inline-flex items-center justify-center rounded-lg border border-blue-600 bg-white px-4 py-2.5 font-medium text-blue-600 transition hover:bg-blue-50"
            >
              📷 Registro Fotográfico
            </Link>

            <Link
              href={`/imoveis/${imovel.id}/editar`}
              className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white transition hover:bg-blue-700"
            >
              ✏ Editar imóvel
            </Link>
          </div>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Dados do Imóvel
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <p className="text-sm text-slate-500">
                Cliente
              </p>

              {imovel.cliente ? (
                <Link
                  href={`/clientes/${imovel.cliente.id}`}
                  className="font-medium text-blue-600 hover:underline"
                >
                  {imovel.cliente.nome}
                </Link>
              ) : (
                <p className="font-medium text-slate-900">
                  Não vinculado
                </p>
              )}
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Código do cliente
              </p>

              <p className="font-medium text-slate-900">
                {imovel.cliente?.codigo ??
                  "Não informado"}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Tipo
              </p>

              <p className="font-medium text-slate-900">
                {obterLabelTipoImovel(imovel.tipo)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Finalidade
              </p>

              <p className="font-medium text-slate-900">
                {formatarEnum(imovel.finalidade)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Status
              </p>

              <span
                className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                  imovel.status === "ATIVO"
                    ? "bg-green-100 text-green-700"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {obterLabelStatusImovel(
                  imovel.status,
                )}
              </span>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Endereço
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <p className="text-sm text-slate-500">
                CEP
              </p>

              <p className="font-medium text-slate-900">
                {campo(imovel.cep)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Logradouro
              </p>

              <p className="font-medium text-slate-900">
                {campo(imovel.logradouro)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Número
              </p>

              <p className="font-medium text-slate-900">
                {campo(imovel.numero)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Complemento
              </p>

              <p className="font-medium text-slate-900">
                {campo(imovel.complemento)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Bairro
              </p>

              <p className="font-medium text-slate-900">
                {campo(imovel.bairro)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Cidade
              </p>

              <p className="font-medium text-slate-900">
                {campo(imovel.cidade)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Estado
              </p>

              <p className="font-medium text-slate-900">
                {campo(imovel.estado)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Latitude
              </p>

              <p className="font-medium text-slate-900">
                {numero(imovel.latitude)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Longitude
              </p>

              <p className="font-medium text-slate-900">
                {numero(imovel.longitude)}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Características
          </h2>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-sm text-slate-500">
                Área do terreno
              </p>

              <p className="font-medium text-slate-900">
                {numero(
                  imovel.areaTerreno,
                  " m²",
                )}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Área construída
              </p>

              <p className="font-medium text-slate-900">
                {numero(
                  imovel.areaConstruida,
                  " m²",
                )}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Área privativa
              </p>

              <p className="font-medium text-slate-900">
                {numero(
                  imovel.areaPrivativa,
                  " m²",
                )}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Quartos
              </p>

              <p className="font-medium text-slate-900">
                {numero(imovel.quartos)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Suítes
              </p>

              <p className="font-medium text-slate-900">
                {numero(imovel.suites)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Banheiros
              </p>

              <p className="font-medium text-slate-900">
                {numero(imovel.banheiros)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Vagas
              </p>

              <p className="font-medium text-slate-900">
                {numero(imovel.vagas)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Ano de construção
              </p>

              <p className="font-medium text-slate-900">
                {numero(imovel.anoConstrucao)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Padrão construtivo
              </p>

              <p className="font-medium text-slate-900">
                {campo(
                  imovel.padraoConstrutivo,
                )}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Conservação
              </p>

              <p className="font-medium text-slate-900">
                {campo(imovel.conservacao)}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Descrição
          </h2>

          <p className="whitespace-pre-wrap text-slate-700">
            {campo(imovel.descricao)}
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Observações
          </h2>

          <p className="whitespace-pre-wrap text-slate-700">
            {campo(imovel.observacoes)}
          </p>
        </section>
      </div>
    </AppLayout>
  );
}
