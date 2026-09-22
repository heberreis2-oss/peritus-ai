"use server";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  converterDataOpcional,
  converterTextoOpcional,
  extrairVistoriaFormValues,
  validarVistoriaFormValues,
  type VistoriaFormState,
} from "./schema";

function montarEstadoComErro(
  message: string,
  values: ReturnType<typeof extrairVistoriaFormValues>,
  errors: VistoriaFormState["errors"] = {},
): VistoriaFormState {
  return {
    success: false,
    message,
    errors,
    values,
  };
}

function normalizarCodigo(numero: number) {
  return `VIS-${String(numero).padStart(6, "0")}`;
}

async function gerarProximoCodigoVistoria() {
  const ultimaVistoria = await prisma.vistoria.findFirst({
    select: {
      codigo: true,
    },
    orderBy: {
      criadoEm: "desc",
    },
  });

  if (!ultimaVistoria) {
    return normalizarCodigo(1);
  }

  const correspondencia = ultimaVistoria.codigo.match(/(\d+)$/);
  const ultimoNumero = correspondencia
    ? Number.parseInt(correspondencia[1], 10)
    : 0;

  return normalizarCodigo(
    Number.isNaN(ultimoNumero) ? 1 : ultimoNumero + 1,
  );
}

type ResultadoValidacaoRelacionamentos =
  | {
      valido: true;
    }
  | {
      valido: false;
      campo: "imovelId" | "avaliacaoId";
      mensagem: string;
    };

async function validarRelacionamentos(
  imovelId: string,
  avaliacaoId: string,
): Promise<ResultadoValidacaoRelacionamentos> {
  const [imovel, avaliacao] = await Promise.all([
    prisma.imovel.findUnique({
      where: {
        id: imovelId,
      },
      select: {
        id: true,
      },
    }),

    avaliacaoId
      ? prisma.avaliacao.findUnique({
          where: {
            id: avaliacaoId,
          },
          select: {
            id: true,
            imovelId: true,
          },
        })
      : Promise.resolve(null),
  ]);

  if (!imovel) {
    return {
      valido: false,
      campo: "imovelId",
      mensagem:
        "O imóvel selecionado não existe ou foi removido.",
    };
  }

  if (avaliacaoId && !avaliacao) {
    return {
      valido: false,
      campo: "avaliacaoId",
      mensagem:
        "A avaliação selecionada não existe ou foi removida.",
    };
  }

  if (
    avaliacao &&
    avaliacao.imovelId &&
    avaliacao.imovelId !== imovelId
  ) {
    return {
      valido: false,
      campo: "avaliacaoId",
      mensagem:
        "A avaliação selecionada pertence a outro imóvel.",
    };
  }

  return {
    valido: true,
  };
}

function erroPrismaEhCodigoDuplicado(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

function obterMensagemErroPrisma(error: unknown) {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError
  ) {
    if (error.code === "P2003") {
      return "Não foi possível salvar a vistoria porque um dos vínculos informados é inválido.";
    }

    if (error.code === "P2025") {
      return "O registro solicitado não foi encontrado.";
    }
  }

  return "Não foi possível salvar a vistoria. Tente novamente.";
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

export async function criarVistoria(
  _previousState: VistoriaFormState,
  formData: FormData,
): Promise<VistoriaFormState> {
  await exigirUsuarioAutenticado();
  const values = extrairVistoriaFormValues(formData);
  const validacao = validarVistoriaFormValues(values);

  if (!validacao.valido) {
    return montarEstadoComErro(
      "Revise os campos destacados antes de continuar.",
      values,
      validacao.errors,
    );
  }

  const validacaoRelacionamentos =
    await validarRelacionamentos(
      values.imovelId,
      values.avaliacaoId,
    );

  if (!validacaoRelacionamentos.valido) {
    return montarEstadoComErro(
      validacaoRelacionamentos.mensagem,
      values,
      {
        [validacaoRelacionamentos.campo]:
          validacaoRelacionamentos.mensagem,
      },
    );
  }

  let vistoriaId = "";

  try {
    for (let tentativa = 0; tentativa < 3; tentativa += 1) {
      try {
        const codigo = await gerarProximoCodigoVistoria();

        const vistoria = await prisma.vistoria.create({
          data: {
            codigo,
            titulo: values.titulo,
            imovelId: values.imovelId,
            avaliacaoId:
              converterTextoOpcional(values.avaliacaoId),
            dataAgendada: converterDataOpcional(
              values.dataAgendada,
            ),
            dataRealizada: converterDataOpcional(
              values.dataRealizada,
            ),
            responsavelTecnico: converterTextoOpcional(
              values.responsavelTecnico,
            ),
            registroProfissional: converterTextoOpcional(
              values.registroProfissional,
            ),
            acompanhante: converterTextoOpcional(
              values.acompanhante,
            ),
            telefoneAcompanhante:
              converterTextoOpcional(
                values.telefoneAcompanhante,
              ),
            condicoesAcesso: converterTextoOpcional(
              values.condicoesAcesso,
            ),
            estadoConservacao: converterTextoOpcional(
              values.estadoConservacao,
            ),
            infraestrutura: converterTextoOpcional(
              values.infraestrutura,
            ),
            caracteristicasObservadas:
              converterTextoOpcional(
                values.caracteristicasObservadas,
              ),
            anotacoesTecnicas: converterTextoOpcional(
              values.anotacoesTecnicas,
            ),
            observacoes: converterTextoOpcional(
              values.observacoes,
            ),
            status: values.status,
          },
          select: {
            id: true,
          },
        });

        vistoriaId = vistoria.id;
        break;
      } catch (error) {
        const ultimaTentativa = tentativa === 2;

        if (
          erroPrismaEhCodigoDuplicado(error) &&
          !ultimaTentativa
        ) {
          continue;
        }

        throw error;
      }
    }
  } catch (error) {
    console.error("Erro ao criar vistoria:", error);

    const mensagem = obterMensagemErroPrisma(error);

    return montarEstadoComErro(
      mensagem,
      values,
      {
        form: mensagem,
      },
    );
  }

  if (!vistoriaId) {
    return montarEstadoComErro(
      "Não foi possível gerar o código da vistoria. Tente novamente.",
      values,
      {
        form: "Falha ao gerar o código da vistoria.",
      },
    );
  }

  revalidatePath("/vistorias");
  revalidatePath(`/imoveis/${values.imovelId}`);

  if (values.avaliacaoId) {
    revalidatePath(
      `/avaliacoes/${values.avaliacaoId}`,
    );
  }

  redirect(`/vistorias/${vistoriaId}`);
}

export async function atualizarVistoria(
  vistoriaId: string,
  _previousState: VistoriaFormState,
  formData: FormData,
): Promise<VistoriaFormState> {
  await exigirUsuarioAutenticado();
  const values = extrairVistoriaFormValues(formData);
  const validacao = validarVistoriaFormValues(values);

  if (!vistoriaId) {
    return montarEstadoComErro(
      "Vistoria inválida.",
      values,
      {
        form: "O identificador da vistoria não foi informado.",
      },
    );
  }

  if (!validacao.valido) {
    return montarEstadoComErro(
      "Revise os campos destacados antes de continuar.",
      values,
      validacao.errors,
    );
  }

  const [vistoriaAtual, validacaoRelacionamentos] =
    await Promise.all([
      prisma.vistoria.findUnique({
        where: {
          id: vistoriaId,
        },
        select: {
          id: true,
          imovelId: true,
          avaliacaoId: true,
        },
      }),

      validarRelacionamentos(
        values.imovelId,
        values.avaliacaoId,
      ),
    ]);

  if (!vistoriaAtual) {
    return montarEstadoComErro(
      "A vistoria não foi encontrada.",
      values,
      {
        form: "A vistoria pode ter sido removida.",
      },
    );
  }

  if (!validacaoRelacionamentos.valido) {
    return montarEstadoComErro(
      validacaoRelacionamentos.mensagem,
      values,
      {
        [validacaoRelacionamentos.campo]:
          validacaoRelacionamentos.mensagem,
      },
    );
  }

  try {
    await prisma.vistoria.update({
      where: {
        id: vistoriaId,
      },
      data: {
        titulo: values.titulo,
        imovelId: values.imovelId,
        avaliacaoId:
          converterTextoOpcional(values.avaliacaoId),
        dataAgendada: converterDataOpcional(
          values.dataAgendada,
        ),
        dataRealizada: converterDataOpcional(
          values.dataRealizada,
        ),
        responsavelTecnico: converterTextoOpcional(
          values.responsavelTecnico,
        ),
        registroProfissional: converterTextoOpcional(
          values.registroProfissional,
        ),
        acompanhante: converterTextoOpcional(
          values.acompanhante,
        ),
        telefoneAcompanhante:
          converterTextoOpcional(
            values.telefoneAcompanhante,
          ),
        condicoesAcesso: converterTextoOpcional(
          values.condicoesAcesso,
        ),
        estadoConservacao: converterTextoOpcional(
          values.estadoConservacao,
        ),
        infraestrutura: converterTextoOpcional(
          values.infraestrutura,
        ),
        caracteristicasObservadas:
          converterTextoOpcional(
            values.caracteristicasObservadas,
          ),
        anotacoesTecnicas: converterTextoOpcional(
          values.anotacoesTecnicas,
        ),
        observacoes: converterTextoOpcional(
          values.observacoes,
        ),
        status: values.status,
      },
    });
  } catch (error) {
    console.error("Erro ao atualizar vistoria:", error);

    const mensagem = obterMensagemErroPrisma(error);

    return montarEstadoComErro(
      mensagem,
      values,
      {
        form: mensagem,
      },
    );
  }

  revalidatePath("/vistorias");
  revalidatePath(`/vistorias/${vistoriaId}`);
  revalidatePath(`/vistorias/${vistoriaId}/editar`);
  revalidatePath(`/imoveis/${values.imovelId}`);

  if (vistoriaAtual.imovelId !== values.imovelId) {
    revalidatePath(`/imoveis/${vistoriaAtual.imovelId}`);
  }

  if (values.avaliacaoId) {
    revalidatePath(
      `/avaliacoes/${values.avaliacaoId}`,
    );
  }

  if (
    vistoriaAtual.avaliacaoId &&
    vistoriaAtual.avaliacaoId !== values.avaliacaoId
  ) {
    revalidatePath(
      `/avaliacoes/${vistoriaAtual.avaliacaoId}`,
    );
  }

  redirect(`/vistorias/${vistoriaId}`);
}

export async function excluirVistoria(
  vistoriaId: string,
) {
  await exigirUsuarioAutenticado();
  if (!vistoriaId) {
    redirect("/vistorias");
  }

  const vistoria = await prisma.vistoria.findUnique({
    where: {
      id: vistoriaId,
    },
    select: {
      id: true,
      imovelId: true,
      avaliacaoId: true,
    },
  });

  if (!vistoria) {
    redirect("/vistorias");
  }

  try {
    await prisma.vistoria.delete({
      where: {
        id: vistoriaId,
      },
    });
  } catch (error) {
    console.error("Erro ao excluir vistoria:", error);
    redirect(`/vistorias/${vistoriaId}`);
  }

  revalidatePath("/vistorias");
  revalidatePath(`/imoveis/${vistoria.imovelId}`);

  if (vistoria.avaliacaoId) {
    revalidatePath(
      `/avaliacoes/${vistoria.avaliacaoId}`,
    );
  }

  redirect("/vistorias");
}