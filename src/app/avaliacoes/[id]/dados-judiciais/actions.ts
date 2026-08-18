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

function campoMarcado(
  formData: FormData,
  campo: string,
) {
  const valor =
    formData.get(campo);

  return (
    valor === "on" ||
    valor === "true" ||
    valor === "1"
  );
}

function limparLinha(
  valor: string,
) {
  return valor
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Monta a relação de documentos
 * EFETIVAMENTE informados pelo avaliador.
 *
 * O sistema não presume matrícula,
 * IPTU, autos, plantas ou qualquer
 * outro documento.
 */
function obterDocumentosAnalisados(
  formData: FormData,
) {
  const documentos: string[] = [];

  const documentosPadrao = [
    {
      campo:
        "documentoMatricula",
      descricao:
        "Matrícula do imóvel",
    },

    {
      campo:
        "documentoIPTU",
      descricao:
        "Carnê ou espelho de IPTU",
    },

    {
      campo:
        "documentoPlanta",
      descricao:
        "Plantas ou projetos do imóvel",
    },

    {
      campo:
        "documentoCertidao",
      descricao:
        "Certidões apresentadas",
    },

    {
      campo:
        "documentoAutos",
      descricao:
        "Documentos constantes nos autos",
    },

    {
      campo:
        "documentoEscritura",
      descricao:
        "Escritura pública",
    },

    {
      campo:
        "documentoContrato",
      descricao:
        "Contrato ou instrumento particular",
    },

    {
      campo:
        "documentoCondominio",
      descricao:
        "Documentos do condomínio",
    },
  ];

  for (
    const documento of
    documentosPadrao
  ) {
    if (
      campoMarcado(
        formData,
        documento.campo,
      )
    ) {
      documentos.push(
        documento.descricao,
      );
    }
  }

  /*
   * Campo livre para documentos
   * que não estejam no checklist.
   *
   * Uma linha = um documento.
   */
  const outrosDocumentos =
    obterTexto(
      formData,
      "outrosDocumentosAnalisados",
    );

  if (outrosDocumentos) {
    const linhas =
      outrosDocumentos
        .split(/\r?\n/)
        .map(limparLinha)
        .filter(Boolean);

    documentos.push(
      ...linhas,
    );
  }

  /*
   * Compatibilidade com a tela antiga.
   *
   * Enquanto a interface antiga ainda
   * estiver aberta no navegador, ela
   * pode enviar o campo único
   * "documentosAnalisados".
   *
   * Esse conteúdo também é aceito,
   * mas nunca é criado automaticamente.
   */
  if (
    documentos.length === 0
  ) {
    const campoLegado =
      obterTexto(
        formData,
        "documentosAnalisados",
      );

    if (campoLegado) {
      const linhas =
        campoLegado
          .split(/\r?\n|;/)
          .map(limparLinha)
          .filter(Boolean);

      documentos.push(
        ...linhas,
      );
    }
  }

  /*
   * Remove duplicidades sem alterar
   * a ordem informada.
   */
  const documentosUnicos =
    Array.from(
      new Set(
        documentos,
      ),
    );

  if (
    documentosUnicos.length ===
    0
  ) {
    return null;
  }

  /*
   * Armazenamos uma linha por documento.
   * O laudo poderá apresentar essa lista
   * exatamente como foi confirmada.
   */
  return documentosUnicos.join(
    "\n",
  );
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
    obterDocumentosAnalisados(
      formData,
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

  /*
   * IMPORTANTE:
   *
   * documentosAnalisados pode ser null.
   *
   * Isso é proposital.
   *
   * Se nenhum documento for marcado ou
   * informado, o sistema NÃO inventará
   * uma relação de documentos.
   */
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
        descricaoDiligencia ||
        null,

      documentosAnalisados,

      observacoesProcessuais:
        observacoesProcessuais ||
        null,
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
        descricaoDiligencia ||
        null,

      documentosAnalisados,

      observacoesProcessuais:
        observacoesProcessuais ||
        null,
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