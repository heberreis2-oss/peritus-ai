"use server";

import { obterUsuarioSessao } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { revalidatePath } from "next/cache";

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
  const valor =
    formData.get(campo);

  return typeof valor === "string"
    ? valor.trim()
    : "";
}

function obterOrigem(
  valor: string,
) {
  if (
    valor !== "JUIZO" &&
    valor !== "AUTOR" &&
    valor !== "REU"
  ) {
    throw new Error(
      "Origem do quesito inválida.",
    );
  }

  return valor;
}

async function obterDadosJudiciais(
  avaliacaoId: string,
) {
  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id: avaliacaoId,
      },

      select: {
        id: true,
        naturezaTrabalho: true,

        dadosJudiciais: {
          select: {
            id: true,
          },
        },
      },
    });

  if (!avaliacao) {
    throw new Error(
      "Avaliação não encontrada.",
    );
  }

  if (
    avaliacao.naturezaTrabalho !==
    "JUDICIAL"
  ) {
    throw new Error(
      "Quesitos só podem ser cadastrados em avaliações judiciais.",
    );
  }

  if (!avaliacao.dadosJudiciais) {
    throw new Error(
      "Preencha primeiro os dados judiciais da avaliação.",
    );
  }

  return avaliacao.dadosJudiciais;
}

export async function criarQuesitoJudicial(
  avaliacaoId: string,
  formData: FormData,
) {
  await exigirUsuarioAutenticado();

  const dadosJudiciais =
    await obterDadosJudiciais(
      avaliacaoId,
    );

  const origem =
    obterOrigem(
      obterTexto(
        formData,
        "origem",
      ),
    );

  const texto =
    obterTexto(
      formData,
      "texto",
    );

  const resposta =
    obterTexto(
      formData,
      "resposta",
    );

  const naoAplicavel =
    formData.get(
      "naoAplicavel",
    ) === "on";

  if (!texto) {
    throw new Error(
      "Informe o texto do quesito.",
    );
  }

  const ultimoQuesito =
    await prisma.quesitoJudicial.findFirst({
      where: {
        dadosJudiciaisId:
          dadosJudiciais.id,
        origem,
      },

      orderBy: {
        ordem: "desc",
      },

      select: {
        ordem: true,
      },
    });

  const ordem =
    (ultimoQuesito?.ordem ?? 0) + 1;

  await prisma.quesitoJudicial.create({
    data: {
      dadosJudiciaisId:
        dadosJudiciais.id,
      origem,
      ordem,
      texto,
      resposta:
        resposta || null,
      naoAplicavel,
    },
  });

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/quesitos`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/laudo`,
  );
}

export async function atualizarQuesitoJudicial(
  avaliacaoId: string,
  quesitoId: string,
  formData: FormData,
) {
  await exigirUsuarioAutenticado();

  const dadosJudiciais =
    await obterDadosJudiciais(
      avaliacaoId,
    );

  const quesito =
    await prisma.quesitoJudicial.findUnique({
      where: {
        id: quesitoId,
      },

      select: {
        id: true,
        dadosJudiciaisId: true,
      },
    });

  if (
    !quesito ||
    quesito.dadosJudiciaisId !==
      dadosJudiciais.id
  ) {
    throw new Error(
      "Quesito não encontrado.",
    );
  }

  const origem =
    obterOrigem(
      obterTexto(
        formData,
        "origem",
      ),
    );

  const texto =
    obterTexto(
      formData,
      "texto",
    );

  const resposta =
    obterTexto(
      formData,
      "resposta",
    );

  const naoAplicavel =
    formData.get(
      "naoAplicavel",
    ) === "on";

  if (!texto) {
    throw new Error(
      "Informe o texto do quesito.",
    );
  }

  await prisma.quesitoJudicial.update({
    where: {
      id: quesito.id,
    },

    data: {
      origem,
      texto,
      resposta:
        resposta || null,
      naoAplicavel,
    },
  });

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/quesitos`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/laudo`,
  );
}

export async function excluirQuesitoJudicial(
  avaliacaoId: string,
  quesitoId: string,
) {
  await exigirUsuarioAutenticado();

  const dadosJudiciais =
    await obterDadosJudiciais(
      avaliacaoId,
    );

  const quesito =
    await prisma.quesitoJudicial.findUnique({
      where: {
        id: quesitoId,
      },

      select: {
        id: true,
        dadosJudiciaisId: true,
      },
    });

  if (
    !quesito ||
    quesito.dadosJudiciaisId !==
      dadosJudiciais.id
  ) {
    throw new Error(
      "Quesito não encontrado.",
    );
  }

  await prisma.quesitoJudicial.delete({
    where: {
      id: quesito.id,
    },
  });

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/quesitos`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/laudo`,
  );
}