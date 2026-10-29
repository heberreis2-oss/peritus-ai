import { exigirSessaoPagina } from "@/lib/auth";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/prisma";
import { StatusVistoria } from "@/generated/prisma/client";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

function criarCodigoVistoria() {
  const ano = new Date().getFullYear();
  const identificador = randomUUID().slice(0, 8).toUpperCase();

  return `VIS-${ano}-${identificador}`;
}

async function criarVistoria(formData: FormData) {
  "use server";
  await exigirSessaoPagina();

  const avaliacaoId = String(formData.get("avaliacaoId") ?? "");
  const titulo = String(formData.get("titulo") ?? "").trim();
  const dataAgendada = String(formData.get("dataAgendada") ?? "");
  const responsavelTecnico = String(
    formData.get("responsavelTecnico") ?? "",
  ).trim();
  const registroProfissional = String(
    formData.get("registroProfissional") ?? "",
  ).trim();
  const acompanhante = String(formData.get("acompanhante") ?? "").trim();
  const telefoneAcompanhante = String(
    formData.get("telefoneAcompanhante") ?? "",
  ).trim();
  const condicoesAcesso = String(
    formData.get("condicoesAcesso") ?? "",
  ).trim();
  const observacoes = String(formData.get("observacoes") ?? "").trim();
  const statusInformado = String(
    formData.get("status") ?? StatusVistoria.AGENDADA,
  );

  if (!avaliacaoId || !titulo) {
    throw new Error("A avaliação e o título da vistoria são obrigatórios.");
  }

  const avaliacao = await prisma.avaliacao.findUnique({
    where: {
      id: avaliacaoId,
    },
    select: {
      id: true,
      imovelId: true,
    },
  });

  if (!avaliacao) {
    throw new Error("Avaliação não encontrada.");
  }

  if (!avaliacao.imovelId) {
    throw new Error(
      "A avaliação precisa possuir um imóvel antes de receber uma vistoria.",
    );
  }

  const statusValidos = Object.values(StatusVistoria);

  const status = statusValidos.includes(
    statusInformado as StatusVistoria,
  )
    ? (statusInformado as StatusVistoria)
    : StatusVistoria.AGENDADA;

    const vistoriaCriada =
    await prisma.vistoria.create({
      data: {
        codigo: criarCodigoVistoria(),
        avaliacaoId: avaliacao.id,
        imovelId: avaliacao.imovelId,
        titulo,
  
        dataAgendada: dataAgendada
          ? new Date(dataAgendada)
          : null,
  
        responsavelTecnico:
          responsavelTecnico || null,
  
        registroProfissional:
          registroProfissional || null,
  
        acompanhante:
          acompanhante || null,
  
        telefoneAcompanhante:
          telefoneAcompanhante || null,
  
        condicoesAcesso:
          condicoesAcesso || null,
  
        observacoes:
          observacoes || null,
  
        status,
      },
  
      select: {
        id: true,
      },
    });
  
  redirect(
    `/avaliacoes/${avaliacao.id}/vistorias/${vistoriaCriada.id}`,
  );
}

export default async function NovaVistoriaPage({ params }: PageProps) {
  await exigirSessaoPagina();

  const { id } = await params;

  const avaliacao = await prisma.avaliacao.findUnique({
    where: {
      id,
    },
    include: {
      cliente: {
        select: {
          nome: true,
        },
      },
      imovel: {
        select: {
          id: true,
          titulo: true,
          logradouro: true,
          numero: true,
          bairro: true,
          cidade: true,
          estado: true,
        },
      },
    },
  });

  if (!avaliacao) {
    notFound();
  }

  const endereco = avaliacao.imovel
    ? [
        avaliacao.imovel.logradouro,
        avaliacao.imovel.numero,
        avaliacao.imovel.bairro,
        avaliacao.imovel.cidade,
        avaliacao.imovel.estado,
      ]
        .filter(Boolean)
        .join(", ")
    : null;

  if (!avaliacao.imovel) {
    return (
      <main className="min-h-screen bg-slate-50">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          <Link
            href={`/avaliacoes/${avaliacao.id}/vistorias`}
            className="text-sm font-semibold text-slate-600 hover:text-slate-950"
          >
            ← Voltar para vistorias
          </Link>

          <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <h1 className="text-xl font-bold text-amber-950">
              Imóvel não informado
            </h1>

            <p className="mt-2 text-sm leading-6 text-amber-800">
              Vincule um imóvel à avaliação antes de cadastrar uma vistoria.
            </p>

            <Link
              href={`/avaliacoes/${avaliacao.id}`}
              className="mt-6 inline-flex rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Voltar para a avaliação
            </Link>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:py-10">
        <Link
          href={`/avaliacoes/${avaliacao.id}/vistorias`}
          className="inline-flex text-sm font-semibold text-slate-600 transition hover:text-slate-950"
        >
          ← Voltar para vistorias
        </Link>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="border-b border-slate-200 pb-6">
            <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              {avaliacao.codigo}
            </span>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Nova vistoria
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              {avaliacao.titulo}
            </p>

            <div className="mt-4 rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">
                {avaliacao.imovel.titulo}
              </p>

              {endereco && (
                <p className="mt-1 text-sm text-slate-500">{endereco}</p>
              )}

              {avaliacao.cliente && (
                <p className="mt-2 text-xs text-slate-500">
                  Cliente: {avaliacao.cliente.nome}
                </p>
              )}
            </div>
          </div>

          <form action={criarVistoria} className="mt-8 space-y-8">
            <input
              type="hidden"
              name="avaliacaoId"
              value={avaliacao.id}
            />

            <section>
              <h2 className="text-lg font-bold text-slate-950">
                Dados gerais
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Informe os dados principais da vistoria.
              </p>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="titulo"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Título *
                  </label>

                  <input
                    id="titulo"
                    name="titulo"
                    type="text"
                    required
                    placeholder="Ex.: Vistoria inicial do imóvel"
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dataAgendada"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Data agendada
                  </label>

                  <input
                    id="dataAgendada"
                    name="dataAgendada"
                    type="datetime-local"
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="status"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Situação
                  </label>

                  <select
                    id="status"
                    name="status"
                    defaultValue={StatusVistoria.AGENDADA}
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  >
                    <option value={StatusVistoria.AGENDADA}>
                      Agendada
                    </option>
                    <option value={StatusVistoria.EM_ANDAMENTO}>
                      Em andamento
                    </option>
                    <option value={StatusVistoria.REALIZADA}>
                      Realizada
                    </option>
                    <option value={StatusVistoria.CANCELADA}>
                      Cancelada
                    </option>
                  </select>
                </div>
              </div>
            </section>

            <section className="border-t border-slate-200 pt-8">
              <h2 className="text-lg font-bold text-slate-950">
                Responsável técnico
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="responsavelTecnico"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Nome
                  </label>

                  <input
                    id="responsavelTecnico"
                    name="responsavelTecnico"
                    type="text"
                    defaultValue={avaliacao.responsavelTecnico ?? ""}
                    placeholder="Nome do responsável"
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="registroProfissional"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Registro profissional
                  </label>

                  <input
                    id="registroProfissional"
                    name="registroProfissional"
                    type="text"
                    defaultValue={
                      avaliacao.registroProfissional ?? ""
                    }
                    placeholder="Ex.: CREA 000000"
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>
              </div>
            </section>

            <section className="border-t border-slate-200 pt-8">
              <h2 className="text-lg font-bold text-slate-950">
                Acompanhante
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="acompanhante"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Nome
                  </label>

                  <input
                    id="acompanhante"
                    name="acompanhante"
                    type="text"
                    placeholder="Pessoa que acompanhará a vistoria"
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="telefoneAcompanhante"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Telefone
                  </label>

                  <input
                    id="telefoneAcompanhante"
                    name="telefoneAcompanhante"
                    type="tel"
                    placeholder="(00) 00000-0000"
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>
              </div>
            </section>

            <section className="border-t border-slate-200 pt-8">
              <h2 className="text-lg font-bold text-slate-950">
                Informações adicionais
              </h2>

              <div className="mt-5 space-y-5">
                <div>
                  <label
                    htmlFor="condicoesAcesso"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Condições de acesso
                  </label>

                  <textarea
                    id="condicoesAcesso"
                    name="condicoesAcesso"
                    rows={4}
                    placeholder="Ex.: Acesso autorizado pelo proprietário, imóvel ocupado..."
                    className="mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="observacoes"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Observações
                  </label>

                  <textarea
                    id="observacoes"
                    name="observacoes"
                    rows={5}
                    placeholder="Informações importantes para a realização da vistoria..."
                    className="mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>
              </div>
            </section>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-end">
              <Link
                href={`/avaliacoes/${avaliacao.id}/vistorias`}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Cancelar
              </Link>

              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Salvar vistoria
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}