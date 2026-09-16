import { randomUUID } from "crypto";
import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";

import { NextResponse } from "next/server";

import { obterUsuarioSessao } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const TAMANHO_MAXIMO_POR_ARQUIVO = 10 * 1024 * 1024;
const QUANTIDADE_MAXIMA_POR_ENVIO = 20;

const TIPOS_PERMITIDOS = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

type ContextoRota = {
  params: Promise<{
    id: string;
  }>;
};

type ArquivoSalvo = {
  caminhoFisico: string;
  caminhoPublico: string;
  nomeOriginal: string;
  tipoMime: string;
  tamanho: number;
};

function respostaErro(
  mensagem: string,
  status: number,
  detalhes?: unknown,
) {
  return NextResponse.json(
    {
      sucesso: false,
      mensagem,
      ...(detalhes !== undefined
        ? {
            detalhes,
          }
        : {}),
    },
    {
      status,
    },
  );
}

function ehArquivo(
  valor: FormDataEntryValue,
): valor is File {
  return (
    typeof valor === "object" &&
    valor !== null &&
    "arrayBuffer" in valor &&
    typeof valor.arrayBuffer === "function" &&
    "name" in valor &&
    typeof valor.name === "string" &&
    "type" in valor &&
    typeof valor.type === "string" &&
    "size" in valor &&
    typeof valor.size === "number"
  );
}

function obterArquivos(formData: FormData) {
  const arquivos: File[] = [];

  for (const valor of formData.getAll("fotos")) {
    if (ehArquivo(valor) && valor.size > 0) {
      arquivos.push(valor);
    }
  }

  return arquivos;
}

function obterAmbienteId(formData: FormData) {
  const valor = formData.get("ambienteId");

  if (typeof valor !== "string") {
    return null;
  }

  const ambienteId = valor.trim();

  return ambienteId.length > 0
    ? ambienteId
    : null;
}

function validarArquivo(arquivo: File) {
  if (!TIPOS_PERMITIDOS.has(arquivo.type)) {
    return `O arquivo "${arquivo.name}" possui um formato não permitido. Envie imagens JPG, PNG ou WEBP.`;
  }

  if (
    arquivo.size >
    TAMANHO_MAXIMO_POR_ARQUIVO
  ) {
    return `O arquivo "${arquivo.name}" ultrapassa o limite de 10 MB.`;
  }

  return null;
}

async function removerArquivosSalvos(
  arquivos: ArquivoSalvo[],
) {
  await Promise.allSettled(
    arquivos.map((arquivo) =>
      unlink(arquivo.caminhoFisico),
    ),
  );
}

export async function POST(
  request: Request,
  contexto: ContextoRota,
) {
  const usuario = await obterUsuarioSessao();

  if (!usuario) {
    return respostaErro(
      "Usuário não autenticado.",
      401,
    );
  }

  const { id: vistoriaId } =
    await contexto.params;

  const vistoria =
    await prisma.vistoria.findUnique({
      where: {
        id: vistoriaId,
      },
      select: {
        id: true,
      },
    });

  if (!vistoria) {
    return respostaErro(
      "Vistoria não encontrada.",
      404,
    );
  }

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return respostaErro(
      "Não foi possível interpretar os arquivos enviados.",
      400,
    );
  }

  const ambienteId =
    obterAmbienteId(formData);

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
      return respostaErro(
        "Ambiente não encontrado para esta vistoria.",
        404,
      );
    }
  }

  const arquivos = obterArquivos(formData);

  if (arquivos.length === 0) {
    return respostaErro(
      'Nenhuma imagem foi enviada. Envie os arquivos usando o campo "fotos".',
      400,
    );
  }

  if (
    arquivos.length >
    QUANTIDADE_MAXIMA_POR_ENVIO
  ) {
    return respostaErro(
      `Envie no máximo ${QUANTIDADE_MAXIMA_POR_ENVIO} imagens por vez.`,
      400,
    );
  }

  const errosValidacao = arquivos
    .map(validarArquivo)
    .filter(
      (erro): erro is string =>
        erro !== null,
    );

  if (errosValidacao.length > 0) {
    return respostaErro(
      "Existem arquivos inválidos no envio.",
      400,
      errosValidacao,
    );
  }

  const pastaRelativa = path.join(
    "uploads",
    "vistorias",
    vistoriaId,
    ambienteId
      ? "ambientes"
      : "gerais",
    ...(ambienteId ? [ambienteId] : []),
  );

  const pastaFisica = path.join(
    process.cwd(),
    "public",
    pastaRelativa,
  );

  const arquivosSalvos: ArquivoSalvo[] =
    [];

  try {
    await mkdir(pastaFisica, {
      recursive: true,
    });

    for (const arquivo of arquivos) {
      const extensao =
        TIPOS_PERMITIDOS.get(arquivo.type);

      if (!extensao) {
        throw new Error(
          `Tipo de arquivo não suportado: ${arquivo.type}`,
        );
      }

      const nomeSalvo = `${randomUUID()}.${extensao}`;

      const caminhoFisico = path.join(
        pastaFisica,
        nomeSalvo,
      );

      const caminhoPublico = `/${pastaRelativa
        .split(path.sep)
        .join("/")}/${nomeSalvo}`;

      const buffer = Buffer.from(
        await arquivo.arrayBuffer(),
      );

      await writeFile(
        caminhoFisico,
        buffer,
        {
          flag: "wx",
        },
      );

      arquivosSalvos.push({
        caminhoFisico,
        caminhoPublico,
        nomeOriginal: arquivo.name,
        tipoMime: arquivo.type,
        tamanho: arquivo.size,
      });
    }

    const ultimaFoto =
      await prisma.fotoVistoria.findFirst({
        where: {
          vistoriaId,
          ambienteId,
        },
        orderBy: {
          ordem: "desc",
        },
        select: {
          ordem: true,
        },
      });

    const primeiraOrdem =
      (ultimaFoto?.ordem ?? -1) + 1;

    const fotosCriadas =
      await prisma.$transaction(
        arquivosSalvos.map(
          (arquivo, indice) =>
            prisma.fotoVistoria.create({
              data: {
                vistoriaId,
                ambienteId,
                nomeArquivo:
                  arquivo.nomeOriginal,
                arquivo:
                  arquivo.caminhoPublico,
                tipoMime:
                  arquivo.tipoMime,
                tamanho: arquivo.tamanho,
                ordem:
                  primeiraOrdem + indice,
              },
              select: {
                id: true,
                nomeArquivo: true,
                arquivo: true,
                legenda: true,
                ordem: true,
                tipoMime: true,
                tamanho: true,
                ambienteId: true,
                criadoEm: true,
                atualizadoEm: true,
              },
            }),
        ),
      );

    return NextResponse.json(
      {
        sucesso: true,
        mensagem:
          fotosCriadas.length === 1
            ? "Foto adicionada com sucesso."
            : `${fotosCriadas.length} fotos adicionadas com sucesso.`,
        fotos: fotosCriadas,
      },
      {
        status: 201,
      },
    );
  } catch (erro) {
    await removerArquivosSalvos(
      arquivosSalvos,
    );

    console.error(
      "Erro ao enviar fotos da vistoria:",
      erro,
    );

    return respostaErro(
      "Não foi possível salvar as fotos da vistoria.",
      500,
    );
  }
}
