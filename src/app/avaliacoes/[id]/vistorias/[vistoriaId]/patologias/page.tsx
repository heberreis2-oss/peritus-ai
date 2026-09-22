import Image from "next/image";
import Link from "next/link";
import {
  notFound,
  redirect,
} from "next/navigation";
import { revalidatePath } from "next/cache";

import { obterUsuarioSessao } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type PatologiasVistoriaPageProps = {
  params: Promise<{
    id: string;
    vistoriaId: string;
  }>;
};

const TAMANHO_MAXIMO_ARQUIVO =
  5 * 1024 * 1024;

const TIPOS_PERMITIDOS = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

function arquivoEhImagemPermitida(
  arquivo: File,
) {
  return TIPOS_PERMITIDOS.includes(
    arquivo.type as
      (typeof TIPOS_PERMITIDOS)[number],
  );
}

async function converterArquivoParaDataUrl(
  arquivo: File,
) {
  const buffer = Buffer.from(
    await arquivo.arrayBuffer(),
  );

  return `data:${arquivo.type};base64,${buffer.toString(
    "base64",
  )}`;
}

async function exigirUsuarioAutenticado() {
  const usuario =
    await obterUsuarioSessao();

  if (!usuario) {
    throw new Error(
      "Usuário não autenticado.",
    );
  }

  return usuario;
}

function obterTexto(
  formData: FormData,
  campo: string,
) {
  const valor = formData.get(campo);

  return typeof valor === "string"
    ? valor.trim()
    : "";
}

export default async function PatologiasVistoriaPage({
  params,
}: PatologiasVistoriaPageProps) {
  const {
    id: avaliacaoId,
    vistoriaId,
  } = await params;

  const vistoria =
    await prisma.vistoria.findFirst({
      where: {
        id: vistoriaId,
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
          },
        },

        imovel: {
          select: {
            titulo: true,
          },
        },

        ambientes: {
          orderBy: [
            {
              ordem: "asc",
            },
            {
              nome: "asc",
            },
          ],
          select: {
            id: true,
            nome: true,
          },
        },

        fotos: {
          orderBy: [
            {
              ordem: "asc",
            },
            {
              criadoEm: "asc",
            },
          ],
          select: {
            id: true,
            arquivo: true,
            legenda: true,
            nomeArquivo: true,
            ambiente: true,
            ambienteVistoria: {
              select: {
                nome: true,
              },
            },
          },
        },

        patologias: {
          orderBy: {
            criadoEm: "desc",
          },
          select: {
            id: true,
            localizacao: true,
            tipo: true,
            descricao: true,
            gravidade: true,
            recomendacao: true,

            ambiente: {
              select: {
                id: true,
                nome: true,
              },
            },

            foto: {
              select: {
                id: true,
                arquivo: true,
                legenda: true,
                nomeArquivo: true,
              },
            },

            evidencias: {
              orderBy: {
                ordem: "asc",
              },
              select: {
                id: true,
                ordem: true,
                foto: {
                  select: {
                    id: true,
                    arquivo: true,
                    legenda: true,
                    nomeArquivo: true,
                    ambiente: true,
                    ambienteVistoria: {
                      select: {
                        nome: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

  if (
    !vistoria ||
    !vistoria.avaliacao
  ) {
    notFound();
  }

  async function criarPatologia(
    formData: FormData,
  ) {
    "use server";

    await exigirUsuarioAutenticado();

    const tipo =
      obterTexto(
        formData,
        "tipo",
      );

    const descricao =
      obterTexto(
        formData,
        "descricao",
      );

    if (!tipo) {
      throw new Error(
        "Informe o tipo da patologia.",
      );
    }

    if (!descricao) {
      throw new Error(
        "Informe a descrição da patologia.",
      );
    }

    const ambienteId =
      obterTexto(
        formData,
        "ambienteId",
      );

    if (ambienteId) {
      const ambiente =
        await prisma.ambienteVistoria.findFirst({
          where: {
            id: ambienteId,
            vistoriaId,
          },
          select: {
            id: true,
          },
        });

      if (!ambiente) {
        throw new Error(
          "O ambiente selecionado não pertence a esta vistoria.",
        );
      }
    }

    const vistoriaAtual =
      await prisma.vistoria.findFirst({
        where: {
          id: vistoriaId,
          avaliacaoId,
        },
        select: {
          id: true,
          _count: {
            select: {
              fotos: true,
            },
          },
        },
      });

    if (!vistoriaAtual) {
      throw new Error(
        "Vistoria não encontrada.",
      );
    }

    const fotosExistentesSelecionadas =
      formData
        .getAll(
          "fotosExistentes",
        )
        .filter(
          (valor): valor is string =>
            typeof valor === "string" &&
            valor.trim().length > 0,
        )
        .map((valor) =>
          valor.trim(),
        );

    const idsFotosExistentes =
      Array.from(
        new Set(
          fotosExistentesSelecionadas,
        ),
      );

    if (
      idsFotosExistentes.length > 0
    ) {
      const quantidadeValidas =
        await prisma.fotoVistoria.count({
          where: {
            vistoriaId,
            id: {
              in: idsFotosExistentes,
            },
          },
        });

      if (
        quantidadeValidas !==
        idsFotosExistentes.length
      ) {
        throw new Error(
          "Uma ou mais fotografias selecionadas não pertencem a esta vistoria.",
        );
      }
    }

    const arquivosRecebidos = [
      ...formData.getAll(
        "fotoCamera",
      ),
      ...formData.getAll(
        "arquivosEvidencia",
      ),
    ].filter(
      (valor): valor is File =>
        valor instanceof File &&
        valor.size > 0,
    );

    for (
      const arquivo of
      arquivosRecebidos
    ) {
      if (
        !arquivoEhImagemPermitida(
          arquivo,
        )
      ) {
        throw new Error(
          "As evidências devem ser imagens JPG, PNG ou WEBP.",
        );
      }

      if (
        arquivo.size >
        TAMANHO_MAXIMO_ARQUIVO
      ) {
        throw new Error(
          "Cada fotografia deve possuir no máximo 5 MB.",
        );
      }
    }

    const patologia =
      await prisma.patologiaVistoria.create({
        data: {
          vistoriaId,
          ambienteId:
            ambienteId || null,

          localizacao:
            obterTexto(
              formData,
              "localizacao",
            ) || null,

          tipo,
          descricao,

          gravidade:
            obterTexto(
              formData,
              "gravidade",
            ) || null,

          recomendacao:
            obterTexto(
              formData,
              "recomendacao",
            ) || null,
        },
        select: {
          id: true,
        },
      });

    const idsEvidencias: string[] =
      [...idsFotosExistentes];

    let proximaOrdemFoto =
      vistoriaAtual._count.fotos;

    for (
      const arquivo of
      arquivosRecebidos
    ) {
      const dataUrl =
        await converterArquivoParaDataUrl(
          arquivo,
        );

      const fotoCriada =
        await prisma.fotoVistoria.create({
          data: {
            vistoriaId,
            ambienteId:
              ambienteId || null,
            nomeArquivo:
              arquivo.name ||
              `patologia-${Date.now()}`,
            arquivo: dataUrl,
            legenda:
              `Evidência fotográfica — ${tipo}`,
            ambiente: null,
            ordem:
              proximaOrdemFoto,
            tipoMime:
              arquivo.type || null,
            tamanho:
              arquivo.size,
          },
          select: {
            id: true,
          },
        });

      proximaOrdemFoto += 1;
      idsEvidencias.push(
        fotoCriada.id,
      );
    }

    if (
      idsEvidencias.length > 0
    ) {
      await prisma.evidenciaFotoPatologia.createMany({
        data: idsEvidencias.map(
          (fotoId, indice) => ({
            patologiaId:
              patologia.id,
            fotoId,
            ordem: indice,
          }),
        ),
        skipDuplicates: true,
      });

      await prisma.patologiaVistoria.update({
        where: {
          id: patologia.id,
        },
        data: {
          fotoId:
            idsEvidencias[0],
        },
      });
    }

    revalidatePath(
      `/avaliacoes/${avaliacaoId}`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/vistorias`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/fotos`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/patologias`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/laudo`,
    );

    redirect(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/patologias`,
    );
  }

  async function editarPatologia(
    formData: FormData,
  ) {
    "use server";

    await exigirUsuarioAutenticado();

    const patologiaId = obterTexto(formData, "patologiaId");
    const tipo = obterTexto(formData, "tipo");
    const descricao = obterTexto(formData, "descricao");
    const ambienteId = obterTexto(formData, "ambienteId");

    if (!patologiaId) throw new Error("Patologia não informada.");
    if (!tipo) throw new Error("Informe o tipo da patologia.");
    if (!descricao) throw new Error("Informe a descrição da patologia.");

    const patologiaAtual = await prisma.patologiaVistoria.findFirst({
      where: { id: patologiaId, vistoriaId },
      select: { id: true },
    });

    if (!patologiaAtual) throw new Error("Patologia não encontrada.");

    if (ambienteId) {
      const ambiente = await prisma.ambienteVistoria.findFirst({
        where: { id: ambienteId, vistoriaId },
        select: { id: true },
      });
      if (!ambiente) {
        throw new Error("O ambiente selecionado não pertence a esta vistoria.");
      }
    }

    const idsFotosExistentes = Array.from(
      new Set(
        formData.getAll("fotosExistentes")
          .filter((valor): valor is string =>
            typeof valor === "string" && valor.trim().length > 0)
          .map((valor) => valor.trim()),
      ),
    );

    if (idsFotosExistentes.length > 0) {
      const quantidadeValidas = await prisma.fotoVistoria.count({
        where: { vistoriaId, id: { in: idsFotosExistentes } },
      });
      if (quantidadeValidas !== idsFotosExistentes.length) {
        throw new Error("Uma ou mais fotografias selecionadas não pertencem a esta vistoria.");
      }
    }

    const arquivosRecebidos = [
      ...formData.getAll("fotoCamera"),
      ...formData.getAll("arquivosEvidencia"),
    ].filter((valor): valor is File =>
      valor instanceof File && valor.size > 0);

    for (const arquivo of arquivosRecebidos) {
      if (!arquivoEhImagemPermitida(arquivo)) {
        throw new Error("As evidências devem ser imagens JPG, PNG ou WEBP.");
      }
      if (arquivo.size > TAMANHO_MAXIMO_ARQUIVO) {
        throw new Error("Cada fotografia deve possuir no máximo 5 MB.");
      }
    }

    await prisma.patologiaVistoria.update({
      where: { id: patologiaId },
      data: {
        ambienteId: ambienteId || null,
        localizacao: obterTexto(formData, "localizacao") || null,
        tipo,
        descricao,
        gravidade: obterTexto(formData, "gravidade") || null,
        recomendacao: obterTexto(formData, "recomendacao") || null,
      },
    });

    const idsEvidencias: string[] = [...idsFotosExistentes];
    let proximaOrdemFoto = await prisma.fotoVistoria.count({
      where: { vistoriaId },
    });

    for (const arquivo of arquivosRecebidos) {
      const dataUrl = await converterArquivoParaDataUrl(arquivo);
      const fotoCriada = await prisma.fotoVistoria.create({
        data: {
          vistoriaId,
          ambienteId: ambienteId || null,
          nomeArquivo: arquivo.name || `patologia-${Date.now()}`,
          arquivo: dataUrl,
          legenda: `Evidência fotográfica — ${tipo}`,
          ambiente: null,
          ordem: proximaOrdemFoto,
          tipoMime: arquivo.type || null,
          tamanho: arquivo.size,
        },
        select: { id: true },
      });
      proximaOrdemFoto += 1;
      idsEvidencias.push(fotoCriada.id);
    }

    await prisma.evidenciaFotoPatologia.deleteMany({
      where: { patologiaId },
    });

    if (idsEvidencias.length > 0) {
      await prisma.evidenciaFotoPatologia.createMany({
        data: idsEvidencias.map((fotoId, ordem) => ({
          patologiaId,
          fotoId,
          ordem,
        })),
        skipDuplicates: true,
      });
    }

    await prisma.patologiaVistoria.update({
      where: { id: patologiaId },
      data: { fotoId: idsEvidencias[0] ?? null },
    });

    revalidatePath(`/avaliacoes/${avaliacaoId}`);
    revalidatePath(`/avaliacoes/${avaliacaoId}/vistorias`);
    revalidatePath(`/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}`);
    revalidatePath(`/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/fotos`);
    revalidatePath(`/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/patologias`);
    revalidatePath(`/avaliacoes/${avaliacaoId}/laudo`);

    redirect(`/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/patologias`);
  }

  async function excluirPatologia(
    formData: FormData,
  ) {
    "use server";

    await exigirUsuarioAutenticado();

    const patologiaId =
      obterTexto(
        formData,
        "patologiaId",
      );

    if (!patologiaId) {
      throw new Error(
        "Patologia não informada.",
      );
    }

    const patologia =
      await prisma.patologiaVistoria.findFirst({
        where: {
          id: patologiaId,
          vistoriaId,
        },
        select: {
          id: true,
        },
      });

    if (!patologia) {
      throw new Error(
        "Patologia não encontrada.",
      );
    }

    await prisma.patologiaVistoria.delete({
      where: {
        id: patologia.id,
      },
    });

    revalidatePath(
      `/avaliacoes/${avaliacaoId}`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/vistorias`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/patologias`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/laudo`,
    );

    redirect(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/patologias`,
    );
  }

  const rotaVistoria =
    `/avaliacoes/${avaliacaoId}` +
    `/vistorias/${vistoriaId}`;

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
        <Link
          href={rotaVistoria}
          className="inline-flex text-sm font-semibold text-slate-600 transition hover:text-slate-950"
        >
          ← Voltar para a vistoria
        </Link>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="border-b border-slate-200 pb-6">
            <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              {vistoria.codigo}
            </span>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Patologias da vistoria
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              {vistoria.avaliacao.codigo}
              {" — "}
              {vistoria.avaliacao.titulo}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Imóvel: {vistoria.imovel.titulo}
            </p>
          </div>

          <form
            action={criarPatologia}
            className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-slate-50 p-5"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-950">
                Registrar patologia
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Cadastre fissuras, umidade, infiltrações, mofo e outras manifestações observadas.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="tipo"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Tipo *
                </label>

                <select
                  id="tipo"
                  name="tipo"
                  required
                  defaultValue=""
                  className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                >
                  <option
                    value=""
                    disabled
                  >
                    Selecione
                  </option>

                  <option value="FISSURA">
                    Fissura
                  </option>

                  <option value="TRINCA">
                    Trinca
                  </option>

                  <option value="RACHADURA">
                    Rachadura
                  </option>

                  <option value="INFILTRACAO">
                    Infiltração
                  </option>

                  <option value="UMIDADE">
                    Umidade
                  </option>

                  <option value="MOFO">
                    Mofo
                  </option>

                  <option value="CORROSAO">
                    Corrosão
                  </option>

                  <option value="DESPRENDIMENTO">
                    Desprendimento de revestimento
                  </option>

                  <option value="RECALQUE">
                    Recalque
                  </option>

                  <option value="OUTRA">
                    Outra
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="gravidade"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Gravidade
                </label>

                <select
                  id="gravidade"
                  name="gravidade"
                  defaultValue=""
                  className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">
                    Não classificada
                  </option>

                  <option value="BAIXA">
                    Baixa
                  </option>

                  <option value="MEDIA">
                    Média
                  </option>

                  <option value="ALTA">
                    Alta
                  </option>

                  <option value="CRITICA">
                    Crítica
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="ambienteId"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Ambiente
                </label>

                <select
                  id="ambienteId"
                  name="ambienteId"
                  defaultValue=""
                  className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">
                    Nenhum ambiente selecionado
                  </option>

                  {vistoria.ambientes.map(
                    (ambiente) => (
                      <option
                        key={ambiente.id}
                        value={ambiente.id}
                      >
                        {ambiente.nome}
                      </option>
                    ),
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="localizacao"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Localização específica
                </label>

                <input
                  id="localizacao"
                  name="localizacao"
                  type="text"
                  placeholder="Ex.: parede norte, teto junto à janela..."
                  className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-950">
                      Evidências fotográficas
                    </h3>

                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Você pode tirar uma foto na hora, enviar imagens do aparelho ou vincular fotografias já cadastradas nesta vistoria.
                    </p>
                  </div>

                  <div className="mt-5 grid gap-5 md:grid-cols-2">
                    <div>
                      <label
                        htmlFor="fotoCamera"
                        className="block text-sm font-semibold text-slate-700"
                      >
                        Câmera
                      </label>

                      <input
                        id="fotoCamera"
                        name="fotoCamera"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        capture="environment"
                        className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                      />

                      <p className="mt-2 text-xs text-slate-500">
                        No celular, use esta opção para registrar a evidência com a câmera. No computador, o navegador pode abrir o seletor de arquivos.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="arquivosEvidencia"
                        className="block text-sm font-semibold text-slate-700"
                      >
                        Galeria / arquivos
                      </label>

                      <input
                        id="arquivosEvidencia"
                        name="arquivosEvidencia"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                      />

                      <p className="mt-2 text-xs text-slate-500">
                        Selecione uma ou várias fotos já existentes. JPG, PNG ou WEBP, até 5 MB por imagem.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-blue-200 pt-5">
                    <p className="text-sm font-semibold text-slate-700">
                      Vincular fotos existentes
                    </p>

                    {vistoria.fotos.length === 0 ? (
                      <p className="mt-2 text-xs text-amber-700">
                        Nenhuma fotografia geral foi cadastrada nesta vistoria.
                      </p>
                    ) : (
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {vistoria.fotos.map(
                          (foto) => {
                            const ambiente =
                              foto.ambienteVistoria
                                ?.nome ??
                              foto.ambiente ??
                              "Sem ambiente";

                            const descricao =
                              foto.legenda ??
                              foto.nomeArquivo;

                            return (
                              <label
                                key={foto.id}
                                className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-blue-300"
                              >
                                <input
                                  type="checkbox"
                                  name="fotosExistentes"
                                  value={foto.id}
                                  className="mt-1 h-4 w-4 rounded border-slate-300"
                                />

                                <span className="min-w-0">
                                  <span className="block text-xs font-bold uppercase tracking-wide text-blue-700">
                                    {ambiente}
                                  </span>

                                  <span className="mt-1 block truncate text-sm text-slate-700">
                                    {descricao}
                                  </span>
                                </span>
                              </label>
                            );
                          },
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="descricao"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Descrição *
                </label>

                <textarea
                  id="descricao"
                  name="descricao"
                  rows={5}
                  required
                  placeholder="Descreva a manifestação observada, sua extensão e características..."
                  className="mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="recomendacao"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Recomendação
                </label>

                <textarea
                  id="recomendacao"
                  name="recomendacao"
                  rows={4}
                  placeholder="Ex.: realizar inspeção especializada, corrigir impermeabilização, monitorar evolução..."
                  className="mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                Salvar patologia
              </button>
            </div>
          </form>

          <section className="mt-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-950">
                  Patologias cadastradas
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Histórico das manifestações registradas nesta vistoria.
                </p>
              </div>

              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">
                {vistoria.patologias.length} registro
                {vistoria.patologias.length ===
                1
                  ? ""
                  : "s"}
              </span>
            </div>

            {vistoria.patologias.length ===
            0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
                <p className="font-semibold text-slate-800">
                  Nenhuma patologia cadastrada
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Caso não tenham sido observadas manifestações, você pode seguir para as observações finais.
                </p>
              </div>
            ) : (
              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                {vistoria.patologias.map(
                  (patologia) => (
                    <article
                      key={patologia.id}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                      {patologia.evidencias.length > 0 ? (
                        <div
                          className={`grid bg-slate-100 ${
                            patologia.evidencias.length === 1
                              ? "grid-cols-1"
                              : "grid-cols-2"
                          }`}
                        >
                          {patologia.evidencias
                            .slice(0, 4)
                            .map(
                              (evidencia) => (
                                <div
                                  key={evidencia.id}
                                  className="relative aspect-[4/3] border border-white"
                                >
                                  <Image
                                    src={
                                      evidencia.foto
                                        .arquivo
                                    }
                                    alt={
                                      evidencia.foto
                                        .legenda ??
                                      evidencia.foto
                                        .nomeArquivo
                                    }
                                    fill
                                    unoptimized
                                    className="object-cover"
                                  />
                                </div>
                              ),
                            )}
                        </div>
                      ) : patologia.foto ? (
                        <div className="relative aspect-[16/9] bg-slate-100">
                          <Image
                            src={
                              patologia.foto
                                .arquivo
                            }
                            alt={
                              patologia.foto
                                .legenda ??
                              patologia.foto
                                .nomeArquivo
                            }
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                      ) : null}

                      <div className="space-y-4 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                              {patologia.ambiente
                                ?.nome ??
                                "Sem ambiente"}
                            </p>

                            <h3 className="mt-1 text-lg font-bold text-slate-950">
                              {patologia.tipo}
                            </h3>
                          </div>

                          {patologia.gravidade ? (
                            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                              {patologia.gravidade}
                            </span>
                          ) : null}
                        </div>

                        <div className="text-xs font-semibold text-slate-500">
                          {patologia.evidencias.length} evidência
                          {patologia.evidencias.length === 1
                            ? ""
                            : "s"} fotográfica
                          {patologia.evidencias.length === 1
                            ? ""
                            : "s"}
                        </div>

                        {patologia.localizacao ? (
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Localização
                            </p>

                            <p className="mt-1 text-sm text-slate-700">
                              {patologia.localizacao}
                            </p>
                          </div>
                        ) : null}

                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            Descrição
                          </p>

                          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                            {patologia.descricao}
                          </p>
                        </div>

                        {patologia.recomendacao ? (
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Recomendação
                            </p>

                            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                              {patologia.recomendacao}
                            </p>
                          </div>
                        ) : null}

                        <details className="rounded-xl border border-blue-200 bg-blue-50/40">
                          <summary className="cursor-pointer px-4 py-3 text-sm font-bold text-blue-800">
                            Editar patologia
                          </summary>

                          <form
                            action={editarPatologia}
                            className="space-y-4 border-t border-blue-200 p-4"
                          >
                            <input type="hidden" name="patologiaId" value={patologia.id} />

                            <div className="grid gap-4 sm:grid-cols-2">
                              <div>
                                <label className="block text-sm font-semibold text-slate-700">Tipo *</label>
                                <select name="tipo" required defaultValue={patologia.tipo} className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm">
                                  <option value="FISSURA">Fissura</option>
                                  <option value="TRINCA">Trinca</option>
                                  <option value="RACHADURA">Rachadura</option>
                                  <option value="INFILTRACAO">Infiltração</option>
                                  <option value="UMIDADE">Umidade</option>
                                  <option value="MOFO">Mofo</option>
                                  <option value="CORROSAO">Corrosão</option>
                                  <option value="DESPRENDIMENTO">Desprendimento de revestimento</option>
                                  <option value="RECALQUE">Recalque</option>
                                  <option value="OUTRA">Outra</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-sm font-semibold text-slate-700">Gravidade</label>
                                <select name="gravidade" defaultValue={patologia.gravidade ?? ""} className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm">
                                  <option value="">Não classificada</option>
                                  <option value="BAIXA">Baixa</option>
                                  <option value="MEDIA">Média</option>
                                  <option value="ALTA">Alta</option>
                                  <option value="CRITICA">Crítica</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-sm font-semibold text-slate-700">Ambiente</label>
                                <select name="ambienteId" defaultValue={patologia.ambiente?.id ?? ""} className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm">
                                  <option value="">Nenhum ambiente selecionado</option>
                                  {vistoria.ambientes.map((ambiente) => (
                                    <option key={ambiente.id} value={ambiente.id}>{ambiente.nome}</option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-sm font-semibold text-slate-700">Localização específica</label>
                                <input name="localizacao" type="text" defaultValue={patologia.localizacao ?? ""} className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm" />
                              </div>
                            </div>

                            <div>
                              <label className="block text-sm font-semibold text-slate-700">Descrição *</label>
                              <textarea name="descricao" rows={5} required defaultValue={patologia.descricao} className="mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm" />
                            </div>

                            <div>
                              <label className="block text-sm font-semibold text-slate-700">Recomendação</label>
                              <textarea name="recomendacao" rows={4} defaultValue={patologia.recomendacao ?? ""} className="mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm" />
                            </div>

                            <div className="rounded-xl border border-slate-200 bg-white p-4">
                              <p className="text-sm font-bold text-slate-800">Evidências fotográficas</p>
                              <p className="mt-1 text-xs text-slate-500">Mantenha marcadas as fotos que devem continuar vinculadas e adicione novas imagens se necessário.</p>

                              {vistoria.fotos.length > 0 ? (
                                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                  {vistoria.fotos.map((foto) => (
                                    <label key={foto.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3">
                                      <input
                                        type="checkbox"
                                        name="fotosExistentes"
                                        value={foto.id}
                                        defaultChecked={patologia.evidencias.some((evidencia) => evidencia.foto.id === foto.id)}
                                        className="mt-1 h-4 w-4"
                                      />
                                      <span className="min-w-0 text-sm text-slate-700">{foto.legenda ?? foto.nomeArquivo}</span>
                                    </label>
                                  ))}
                                </div>
                              ) : null}

                              <div className="mt-4 grid gap-4 md:grid-cols-2">
                                <div>
                                  <label className="block text-sm font-semibold text-slate-700">Câmera</label>
                                  <input name="fotoCamera" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="mt-2 block w-full text-sm" />
                                </div>
                                <div>
                                  <label className="block text-sm font-semibold text-slate-700">Galeria / arquivos</label>
                                  <input name="arquivosEvidencia" type="file" accept="image/jpeg,image/png,image/webp" multiple className="mt-2 block w-full text-sm" />
                                </div>
                              </div>
                            </div>

                            <button type="submit" className="inline-flex w-full items-center justify-center rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800">
                              Salvar alterações
                            </button>
                          </form>
                        </details>

                        <form
                          action={excluirPatologia}
                          className="border-t border-slate-100 pt-4"
                        >
                          <input
                            type="hidden"
                            name="patologiaId"
                            value={patologia.id}
                          />

                          <button
                            type="submit"
                            className="inline-flex w-full items-center justify-center rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                          >
                            Excluir patologia
                          </button>
                        </form>
                      </div>
                    </article>
                  ),
                )}
              </div>
            )}
          </section>

          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-end">
            <Link
              href={rotaVistoria}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Voltar para a vistoria
            </Link>

            <Link
              href={`${rotaVistoria}/observacoes`}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Continuar para observações
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}