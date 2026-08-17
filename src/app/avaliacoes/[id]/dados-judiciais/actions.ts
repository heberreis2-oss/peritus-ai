"use server";

import { obterUsuarioSessao } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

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

export async function salvarDadosJudiciais(
  avaliacaoId: string,
  formData: FormData,
) {
  await exigirUsuarioAutenticado();

  const id =
    avaliacaoId.trim();

  if (!id) {
    throw new Error(
      "Não foi possível identificar a avaliação.",
    );
  }

  const numeroProcesso =
    obterTexto(
      formData,
      "numeroProcesso",
    );

  const tribunal =
    obterTexto(
      formData,
      "tribunal",
    );

  const comarca =
    obterTexto(
      formData,
      "comarca",
    );

  const vara =
    obterTexto(
      formData,
      "vara",
    );

  const autorRequerente =
    obterTexto(
      formData,
      "autorRequerente",
    );

  const reuRequerido =
    obterTexto(
      formData,
      "reuRequerido",
    );

  const magistrado =
    obterTexto(
      formData,
      "magistrado",
    );

  const objetoPericia =
    obterTexto(
      formData,
      "objetoPericia",
    );

  const dataDiligencia =
    obterTexto(
      formData,
      "dataDiligencia",
    );

  const localDiligencia =
    obterTexto(
      formData,
      "localDiligencia",
    );

  const descricaoDiligencia =
    obterTexto(
      formData,
      "descricaoDiligencia",
    );

  const documentosAnalisados =
    obterTexto(
      formData,
      "documentosAnalisados",
    );

  const observacoesProcessuais =
    obterTexto(
      formData,
      "observacoesProcessuais",
    );

  if (!numeroProcesso) {
    throw new Error(
      "Informe o número do processo.",
    );
  }

  if (!tribunal) {
    throw new Error(
      "Informe o tribunal.",
    );
  }

  if (!comarca) {
    throw new Error(
      "Informe a comarca.",
    );
  }

  if (!vara) {
    throw new Error(
      "Informe a vara.",
    );
  }

  if (!autorRequerente) {
    throw new Error(
      "Informe o autor/requerente.",
    );
  }

  if (!reuRequerido) {
    throw new Error(
      "Informe o réu/requerido.",
    );
  }

  if (!objetoPericia) {
    throw new Error(
      "Informe o objeto da perícia.",
    );
  }

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id,
      },

      select: {
        id: true,
        naturezaTrabalho: true,
      },
    });

  if (!avaliacao) {
    throw new Error(
      "A avaliação não foi encontrada.",
    );
  }

  if (
    avaliacao.naturezaTrabalho !==
    "JUDICIAL"
  ) {
    throw new Error(
      "Os dados judiciais só podem ser cadastrados em uma avaliação de natureza judicial.",
    );
  }

  await prisma.dadosJudiciais.upsert({
    where: {
      avaliacaoId: id,
    },

    create: {
      avaliacaoId: id,
      numeroProcesso,
      tribunal,
      comarca,
      vara,
      autorRequerente,
      reuRequerido,
      magistrado:
        magistrado || null,
      objetoPericia,
      dataDiligencia:
        dataDiligencia
          ? new Date(
              `${dataDiligencia}T00:00:00`,
            )
          : null,
      localDiligencia:
        localDiligencia || null,
      descricaoDiligencia:
        descricaoDiligencia || null,
      documentosAnalisados:
        documentosAnalisados || null,
      observacoesProcessuais:
        observacoesProcessuais || null,
    },

    update: {
      numeroProcesso,
      tribunal,
      comarca,
      vara,
      autorRequerente,
      reuRequerido,
      magistrado:
        magistrado || null,
      objetoPericia,
      dataDiligencia:
        dataDiligencia
          ? new Date(
              `${dataDiligencia}T00:00:00`,
            )
          : null,
      localDiligencia:
        localDiligencia || null,
      descricaoDiligencia:
        descricaoDiligencia || null,
      documentosAnalisados:
        documentosAnalisados || null,
      observacoesProcessuais:
        observacoesProcessuais || null,
    },
  });

  revalidatePath(
    `/avaliacoes/${id}`,
  );

  revalidatePath(
    `/avaliacoes/${id}/dados-judiciais`,
  );

  revalidatePath(
    `/avaliacoes/${id}/laudo`,
  );

  redirect(
    `/avaliacoes/${id}?dadosJudiciais=salvos`,
  );
}