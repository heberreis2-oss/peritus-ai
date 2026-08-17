"use server";

import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
import { ambienteSchema } from "@/lib/validations/ambiente";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type AmbienteActionState = {
  sucesso: boolean;
  mensagem: string;
  erros?: Record<string, string[]>;
};

type DirecaoReordenacao = "subir" | "descer";

function extrairDadosFormulario(formData: FormData) {
  return {
    nome: String(formData.get("nome") ?? ""),
    tipo: String(formData.get("tipo") ?? ""),
    descricao: String(formData.get("descricao") ?? ""),
  };
}

function criarUrlAmbientes(
  avaliacaoId: string,
  vistoriaId: string,
) {
  return `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/ambientes`;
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

export async function criarAmbiente(
  avaliacaoId: string,
  vistoriaId: string,
  _estadoAnterior: AmbienteActionState,
  formData: FormData,
): Promise<AmbienteActionState> {
  await exigirUsuarioAutenticado();
  const dadosFormulario =
    extrairDadosFormulario(formData);

  const validacao = ambienteSchema.safeParse({
    ...dadosFormulario,
    ordem: "0",
  });

  if (!validacao.success) {
    return {
      sucesso: false,
      mensagem: "Revise os campos destacados.",
      erros: validacao.error.flatten().fieldErrors,
    };
  }

  const vistoria = await prisma.vistoria.findFirst({
    where: {
      id: vistoriaId,
      avaliacaoId,
    },
    select: {
      id: true,
    },
  });

  if (!vistoria) {
    return {
      sucesso: false,
      mensagem:
        "A vistoria não foi encontrada ou não pertence à avaliação informada.",
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const ultimoAmbiente =
        await tx.ambienteVistoria.findFirst({
          where: {
            vistoriaId,
          },
          orderBy: {
            ordem: "desc",
          },
          select: {
            ordem: true,
          },
        });

      const proximaOrdem =
        (ultimoAmbiente?.ordem ?? 0) + 1;

      await tx.ambienteVistoria.create({
        data: {
          vistoriaId,
          nome: validacao.data.nome,
          tipo: validacao.data.tipo || null,
          ordem: proximaOrdem,
          descricao:
            validacao.data.descricao || null,
        },
      });
    });
  } catch (erro) {
    console.error("Erro ao criar ambiente:", erro);

    return {
      sucesso: false,
      mensagem:
        "Não foi possível salvar o ambiente. Tente novamente em alguns instantes.",
    };
  }

  const ambientesUrl = criarUrlAmbientes(
    avaliacaoId,
    vistoriaId,
  );

  revalidatePath(ambientesUrl);

  redirect(ambientesUrl);
}

export async function atualizarAmbiente(
  avaliacaoId: string,
  vistoriaId: string,
  ambienteId: string,
  _estadoAnterior: AmbienteActionState,
  formData: FormData,
): Promise<AmbienteActionState> {
  await exigirUsuarioAutenticado();
  const dadosFormulario = {
    nome: String(formData.get("nome") ?? ""),
    tipo: String(formData.get("tipo") ?? ""),
    descricao: String(
      formData.get("descricao") ?? "",
    ),
    caracteristicas: String(
      formData.get("caracteristicas") ?? "",
    ),
    observacoes: String(
      formData.get("observacoes") ?? "",
    ),
  };

  const validacao = ambienteSchema.safeParse({
    nome: dadosFormulario.nome,
    tipo: dadosFormulario.tipo,
    descricao: dadosFormulario.descricao,
    ordem: "0",
  });

  if (!validacao.success) {
    return {
      sucesso: false,
      mensagem: "Revise os campos destacados.",
      erros: validacao.error.flatten().fieldErrors,
    };
  }

  const ambiente =
    await prisma.ambienteVistoria.findFirst({
      where: {
        id: ambienteId,
        vistoriaId,
        vistoria: {
          avaliacaoId,
        },
      },
      select: {
        id: true,
      },
    });

  if (!ambiente) {
    return {
      sucesso: false,
      mensagem:
        "O ambiente não foi encontrado ou não pertence à vistoria informada.",
    };
  }

  try {
    await prisma.ambienteVistoria.update({
      where: {
        id: ambienteId,
      },
      data: {
        nome: validacao.data.nome,
        tipo: validacao.data.tipo || null,
        descricao:
          validacao.data.descricao || null,
        caracteristicas:
          dadosFormulario.caracteristicas.trim() ||
          null,
        observacoes:
          dadosFormulario.observacoes.trim() ||
          null,
      },
    });
  } catch (erro) {
    console.error(
      "Erro ao atualizar ambiente:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível atualizar o ambiente. Tente novamente em alguns instantes.",
    };
  }

  const ambienteUrl =
    `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/ambientes/${ambienteId}`;

  const ambientesUrl = criarUrlAmbientes(
    avaliacaoId,
    vistoriaId,
  );

  revalidatePath(ambienteUrl);
  revalidatePath(ambientesUrl);

  redirect(ambienteUrl);
}

export async function excluirAmbiente(
  avaliacaoId: string,
  vistoriaId: string,
  ambienteId: string,
  _estadoAnterior: AmbienteActionState,
): Promise<AmbienteActionState> {
  await exigirUsuarioAutenticado();
  const ambiente =
    await prisma.ambienteVistoria.findFirst({
      where: {
        id: ambienteId,
        vistoriaId,
        vistoria: {
          avaliacaoId,
        },
      },
      select: {
        id: true,
        fotos: {
          select: {
            id: true,
          },
        },
      },
    });

  if (!ambiente) {
    return {
      sucesso: false,
      mensagem:
        "O ambiente não foi encontrado ou não pertence à vistoria informada.",
    };
  }

  const quantidadeFotos = ambiente.fotos.length;

  if (quantidadeFotos > 0) {
    return {
      sucesso: false,
      mensagem:
        `Não é possível excluir este ambiente porque ele possui ${quantidadeFotos} ${
          quantidadeFotos === 1
            ? "foto vinculada"
            : "fotos vinculadas"
        }. Exclua primeiro as fotos do ambiente.`,
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.ambienteVistoria.delete({
        where: {
          id: ambienteId,
        },
      });

      const ambientesRestantes =
        await tx.ambienteVistoria.findMany({
          where: {
            vistoriaId,
          },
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
          },
        });

      for (
        let indice = 0;
        indice < ambientesRestantes.length;
        indice++
      ) {
        await tx.ambienteVistoria.update({
          where: {
            id: ambientesRestantes[indice].id,
          },
          data: {
            ordem: indice + 1,
          },
        });
      }
    });
  } catch (erro) {
    console.error(
      "Erro ao excluir ambiente:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível excluir o ambiente. Tente novamente em alguns instantes.",
    };
  }

  const ambientesUrl = criarUrlAmbientes(
    avaliacaoId,
    vistoriaId,
  );

  revalidatePath(ambientesUrl);

  redirect(ambientesUrl);
}

export async function reordenarAmbiente(
  avaliacaoId: string,
  vistoriaId: string,
  ambienteId: string,
  direcao: DirecaoReordenacao,
  _estadoAnterior: AmbienteActionState,
): Promise<AmbienteActionState> {
  await exigirUsuarioAutenticado();
  const vistoria = await prisma.vistoria.findFirst({
    where: {
      id: vistoriaId,
      avaliacaoId,
    },
    select: {
      id: true,
    },
  });

  if (!vistoria) {
    return {
      sucesso: false,
      mensagem:
        "A vistoria não foi encontrada ou não pertence à avaliação informada.",
    };
  }

  const ambientes =
    await prisma.ambienteVistoria.findMany({
      where: {
        vistoriaId,
      },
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
      },
    });

  const indiceAtual = ambientes.findIndex(
    (ambiente) => ambiente.id === ambienteId,
  );

  if (indiceAtual === -1) {
    return {
      sucesso: false,
      mensagem:
        "O ambiente não foi encontrado nesta vistoria.",
    };
  }

  const indiceDestino =
    direcao === "subir"
      ? indiceAtual - 1
      : indiceAtual + 1;

  if (
    indiceDestino < 0 ||
    indiceDestino >= ambientes.length
  ) {
    return {
      sucesso: true,
      mensagem: "",
    };
  }

  const ambienteAtual = ambientes[indiceAtual];
  const ambienteDestino = ambientes[indiceDestino];

  try {
    await prisma.$transaction(async (tx) => {
      const ordemTemporaria =
        ambientes.length + 1000;

      await tx.ambienteVistoria.update({
        where: {
          id: ambienteAtual.id,
        },
        data: {
          ordem: ordemTemporaria,
        },
      });

      await tx.ambienteVistoria.update({
        where: {
          id: ambienteDestino.id,
        },
        data: {
          ordem: indiceAtual + 1,
        },
      });

      await tx.ambienteVistoria.update({
        where: {
          id: ambienteAtual.id,
        },
        data: {
          ordem: indiceDestino + 1,
        },
      });
    });
  } catch (erro) {
    console.error(
      "Erro ao reordenar ambiente:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível alterar a ordem do ambiente.",
    };
  }

  const ambientesUrl = criarUrlAmbientes(
    avaliacaoId,
    vistoriaId,
  );

  revalidatePath(ambientesUrl);

  return {
    sucesso: true,
    mensagem: "",
  };
}