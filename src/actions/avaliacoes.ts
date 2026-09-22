"use server";

import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
import {
  calcularExclusaoDefinitiva,
  calcularNovaRetencao,
} from "@/lib/retencao/config";
import {
  excluirAvaliacaoDefinitivamente,
} from "@/lib/retencao/servico";
import {
  avaliacaoSchema,
  type AvaliacaoFormData,
  type AvaliacaoFormField,
} from "@/lib/validations/avaliacao";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type AvaliacaoActionState = {
  sucesso: boolean;
  mensagem: string;
  erros?: Partial<
    Record<AvaliacaoFormField, string[]>
  >;
};

export type ExcluirAvaliacaoActionState = {
  sucesso: boolean;
  mensagem: string;
};

type ProfissionalSelecionado = {
  id: string;
  nome: string;
  titulo: string | null;
  creci: string | null;
  cnai: string | null;
};

function obterTexto(
  formData: FormData,
  campo: string,
) {
  const valor = formData.get(campo);

  return typeof valor === "string"
    ? valor
    : "";
}

function obterDadosFormulario(
  formData: FormData,
) {
  return {
    clienteId: obterTexto(
      formData,
      "clienteId",
    ),

    imovelId: obterTexto(
      formData,
      "imovelId",
    ),

    titulo: obterTexto(
      formData,
      "titulo",
    ),

    finalidade: obterTexto(
      formData,
      "finalidade",
    ),

    naturezaTrabalho: obterTexto(
      formData,
      "naturezaTrabalho",
    ),

    dataVistoria: obterTexto(
      formData,
      "dataVistoria",
    ),

    dataReferencia: obterTexto(
      formData,
      "dataReferencia",
    ),

    valorAvaliado: obterTexto(
      formData,
      "valorAvaliado",
    ),

    valorMetroQuadrado: obterTexto(
      formData,
      "valorMetroQuadrado",
    ),

    metodoAvaliacao: obterTexto(
      formData,
      "metodoAvaliacao",
    ),

    grauFundamentacao: obterTexto(
      formData,
      "grauFundamentacao",
    ),

    grauPrecisao: obterTexto(
      formData,
      "grauPrecisao",
    ),

    responsavelTecnico: obterTexto(
      formData,
      "responsavelTecnico",
    ),

    registroProfissional: obterTexto(
      formData,
      "registroProfissional",
    ),

    observacoes: obterTexto(
      formData,
      "observacoes",
    ),

    status: obterTexto(
      formData,
      "status",
    ),
  };
}

function converterData(
  valor?: string,
) {
  if (!valor) {
    return null;
  }

  return new Date(
    `${valor}T12:00:00`,
  );
}

function converterDecimal(
  valor?: string,
) {
  if (!valor) {
    return null;
  }

  return valor
    .replace(/\./g, "")
    .replace(",", ".");
}

function gerarCodigoAvaliacao() {
  const data = new Date();

  const ano = data
    .getFullYear()
    .toString();

  const mes = String(
    data.getMonth() + 1,
  ).padStart(2, "0");

  const dia = String(
    data.getDate(),
  ).padStart(2, "0");

  const identificador = crypto
    .randomUUID()
    .replaceAll("-", "")
    .slice(0, 6)
    .toUpperCase();

  return `AVL-${ano}${mes}${dia}-${identificador}`;
}

function montarRegistroProfissional(
  profissional: ProfissionalSelecionado,
) {
  return [
    profissional.creci
      ? `CRECI ${profissional.creci}`
      : null,

    profissional.cnai
      ? `CNAI ${profissional.cnai}`
      : null,
  ]
    .filter(Boolean)
    .join(" | ");
}

async function buscarProfissional(
  profissionalId: string,
): Promise<
  | {
      profissional: ProfissionalSelecionado;
      erro: null;
    }
  | {
      profissional: null;
      erro: AvaliacaoActionState;
    }
> {
  if (!profissionalId) {
    return {
      profissional: null,
      erro: {
        sucesso: false,
        mensagem:
          "Selecione o responsável técnico da avaliação.",
        erros: {
          responsavelTecnico: [
            "Selecione um profissional cadastrado.",
          ],
        },
      },
    };
  }

  const profissional =
    await prisma.profissional.findUnique({
      where: {
        id: profissionalId,
      },

      select: {
        id: true,
        nome: true,
        titulo: true,
        creci: true,
        cnai: true,
      },
    });

  if (!profissional) {
    return {
      profissional: null,
      erro: {
        sucesso: false,
        mensagem:
          "O profissional selecionado não foi encontrado.",
        erros: {
          responsavelTecnico: [
            "Selecione um profissional válido.",
          ],
        },
      },
    };
  }

  return {
    profissional,
    erro: null,
  };
}

async function validarCliente(
  clienteId?: string,
): Promise<
  AvaliacaoActionState | null
> {
  if (!clienteId) {
    return null;
  }

  const cliente =
    await prisma.cliente.findUnique({
      where: {
        id: clienteId,
      },

      select: {
        id: true,
      },
    });

  if (cliente) {
    return null;
  }

  return {
    sucesso: false,
    mensagem:
      "O cliente selecionado não foi encontrado.",
    erros: {
      clienteId: [
        "Selecione um cliente válido.",
      ],
    },
  };
}

async function validarImovel(
  imovelId?: string,
): Promise<
  AvaliacaoActionState | null
> {
  if (!imovelId) {
    return null;
  }

  const imovel =
    await prisma.imovel.findUnique({
      where: {
        id: imovelId,
      },

      select: {
        id: true,
      },
    });

  if (imovel) {
    return null;
  }

  return {
    sucesso: false,
    mensagem:
      "O imóvel selecionado não foi encontrado.",
    erros: {
      imovelId: [
        "Selecione um imóvel válido.",
      ],
    },
  };
}

function montarDadosAvaliacaoBase(
  dados: AvaliacaoFormData,
  profissional: ProfissionalSelecionado,
) {
  return {
    titulo: dados.titulo,
    finalidade: dados.finalidade,
    naturezaTrabalho:
      dados.naturezaTrabalho,

    dataVistoria: converterData(
      dados.dataVistoria,
    ),

    dataReferencia: converterData(
      dados.dataReferencia,
    ),

    valorAvaliado: converterDecimal(
      dados.valorAvaliado,
    ),

    valorMetroQuadrado: converterDecimal(
      dados.valorMetroQuadrado,
    ),

    metodoAvaliacao:
      dados.metodoAvaliacao ?? null,

    grauFundamentacao:
      dados.grauFundamentacao ?? null,

    grauPrecisao:
      dados.grauPrecisao ?? null,

    responsavelTecnico:
      profissional.nome,

    registroProfissional:
      montarRegistroProfissional(
        profissional,
      ) || null,

    observacoes:
      dados.observacoes ?? null,

    status: dados.status,
  };
}

function montarRelacoesCriacao(
  dados: AvaliacaoFormData,
  profissional: ProfissionalSelecionado,
) {
  return {
    cliente: dados.clienteId
      ? {
          connect: {
            id: dados.clienteId,
          },
        }
      : undefined,

    imovel: dados.imovelId
      ? {
          connect: {
            id: dados.imovelId,
          },
        }
      : undefined,

    profissional: {
      connect: {
        id: profissional.id,
      },
    },
  };
}

function montarRelacoesAtualizacao(
  dados: AvaliacaoFormData,
  profissional: ProfissionalSelecionado,
) {
  return {
    cliente: dados.clienteId
      ? {
          connect: {
            id: dados.clienteId,
          },
        }
      : {
          disconnect: true,
        },

    imovel: dados.imovelId
      ? {
          connect: {
            id: dados.imovelId,
          },
        }
      : {
          disconnect: true,
        },

    profissional: {
      connect: {
        id: profissional.id,
      },
    },
  };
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

export async function criarAvaliacao(
  _estadoAnterior: AvaliacaoActionState,
  formData: FormData,
): Promise<AvaliacaoActionState> {
  await exigirUsuarioAutenticado();

  const resultado =
    avaliacaoSchema.safeParse(
      obterDadosFormulario(
        formData,
      ),
    );

  if (!resultado.success) {
    return {
      sucesso: false,
      mensagem:
        "Existem campos inválidos. Verifique os dados informados.",
      erros:
        resultado.error.flatten()
          .fieldErrors,
    };
  }

  const dados =
    resultado.data;

  const profissionalId =
    obterTexto(
      formData,
      "profissionalId",
    );

  let avaliacaoCriadaId: string;

  try {
    const erroCliente =
      await validarCliente(
        dados.clienteId,
      );

    if (erroCliente) {
      return erroCliente;
    }

    const erroImovel =
      await validarImovel(
        dados.imovelId,
      );

    if (erroImovel) {
      return erroImovel;
    }

    const resultadoProfissional =
      await buscarProfissional(
        profissionalId,
      );

    if (
      resultadoProfissional.erro
    ) {
      return resultadoProfissional.erro;
    }

    const avaliacaoCriada =
      await prisma.avaliacao.create({
        data: {
          codigo:
            gerarCodigoAvaliacao(),

          retencaoAte:
            calcularNovaRetencao(),

          ...montarDadosAvaliacaoBase(
            dados,
            resultadoProfissional.profissional,
          ),

          ...montarRelacoesCriacao(
            dados,
            resultadoProfissional.profissional,
          ),
        },

        select: {
          id: true,
        },
      });

    avaliacaoCriadaId =
      avaliacaoCriada.id;
  } catch (erro) {
    console.error(
      "Erro ao cadastrar avaliação:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível cadastrar a avaliação. Tente novamente.",
    };
  }

  revalidatePath("/");
  revalidatePath("/avaliacoes");

  redirect(
    `/avaliacoes/${avaliacaoCriadaId}`,
  );
}

export async function atualizarAvaliacao(
  id: string,
  _estadoAnterior: AvaliacaoActionState,
  formData: FormData,
): Promise<AvaliacaoActionState> {
  await exigirUsuarioAutenticado();

  if (!id) {
    return {
      sucesso: false,
      mensagem:
        "Não foi possível identificar a avaliação.",
    };
  }

  const resultado =
    avaliacaoSchema.safeParse(
      obterDadosFormulario(
        formData,
      ),
    );

  if (!resultado.success) {
    return {
      sucesso: false,
      mensagem:
        "Existem campos inválidos. Verifique os dados informados.",
      erros:
        resultado.error.flatten()
          .fieldErrors,
    };
  }

  const dados =
    resultado.data;

  const profissionalId =
    obterTexto(
      formData,
      "profissionalId",
    );

  try {
    const avaliacaoExiste =
      await prisma.avaliacao.findUnique({
        where: {
          id,
        },

        select: {
          id: true,
        },
      });

    if (!avaliacaoExiste) {
      return {
        sucesso: false,
        mensagem:
          "A avaliação que você tentou editar não foi encontrada.",
      };
    }

    const erroCliente =
      await validarCliente(
        dados.clienteId,
      );

    if (erroCliente) {
      return erroCliente;
    }

    const erroImovel =
      await validarImovel(
        dados.imovelId,
      );

    if (erroImovel) {
      return erroImovel;
    }

    const resultadoProfissional =
      await buscarProfissional(
        profissionalId,
      );

    if (
      resultadoProfissional.erro
    ) {
      return resultadoProfissional.erro;
    }

    await prisma.avaliacao.update({
      where: {
        id,
      },

      data: {
        ...montarDadosAvaliacaoBase(
          dados,
          resultadoProfissional.profissional,
        ),

        ...montarRelacoesAtualizacao(
          dados,
          resultadoProfissional.profissional,
        ),
      },
    });
  } catch (erro) {
    console.error(
      "Erro ao atualizar avaliação:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível atualizar a avaliação. Tente novamente.",
    };
  }

  revalidatePath("/");
  revalidatePath("/avaliacoes");
  revalidatePath(
    `/avaliacoes/${id}`,
  );
  revalidatePath(
    `/avaliacoes/${id}/editar`,
  );
  revalidatePath(
    `/avaliacoes/${id}/laudo`,
  );

  redirect(
    `/avaliacoes/${id}`,
  );
}

export async function excluirAvaliacao(
  id: string,
): Promise<ExcluirAvaliacaoActionState> {
  await exigirUsuarioAutenticado();

  if (!id) {
    return {
      sucesso: false,
      mensagem:
        "Não foi possível identificar a avaliação.",
    };
  }

  try {
    const avaliacao =
      await prisma.avaliacao.findUnique({
        where: {
          id,
        },

        select: {
          id: true,
        },
      });

    if (!avaliacao) {
      return {
        sucesso: false,
        mensagem:
          "A avaliação não foi encontrada.",
      };
    }

    const agora = new Date();

    await prisma.avaliacao.update({
      where: {
        id,
      },
      data: {
        excluidoEm: agora,
        excluirDefinitivamenteEm:
          calcularExclusaoDefinitiva(agora),
      },
    });

    revalidatePath("/");
    revalidatePath(
      "/avaliacoes",
    );

    return {
      sucesso: true,
      mensagem:
        "Trabalho enviado à lixeira. Ele poderá ser recuperado durante 7 dias.",
    };
  } catch (erro) {
    console.error(
      "Erro ao excluir avaliação:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível excluir a avaliação. Tente novamente.",
    };
  }
}

export async function manterAvaliacaoPorMais60Dias(
  id: string,
): Promise<ExcluirAvaliacaoActionState> {
  await exigirUsuarioAutenticado();

  if (!id) {
    return {
      sucesso: false,
      mensagem:
        "Não foi possível identificar o trabalho.",
    };
  }

  try {
    await prisma.avaliacao.update({
      where: {
        id,
        excluidoEm: null,
      },
      data: {
        retencaoAte:
          calcularNovaRetencao(),
      },
    });

    revalidatePath("/");
    revalidatePath("/avaliacoes");

    return {
      sucesso: true,
      mensagem:
        "Trabalho mantido por mais 60 dias.",
    };
  } catch (erro) {
    console.error(
      "Erro ao prorrogar retenção da avaliação:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível prorrogar o prazo do trabalho.",
    };
  }
}

export async function restaurarAvaliacao(
  id: string,
): Promise<ExcluirAvaliacaoActionState> {
  await exigirUsuarioAutenticado();

  try {
    await prisma.avaliacao.update({
      where: {
        id,
        excluidoEm: {
          not: null,
        },
      },
      data: {
        retencaoAte:
          calcularNovaRetencao(),
        excluidoEm: null,
        excluirDefinitivamenteEm: null,
      },
    });

    revalidatePath("/");
    revalidatePath("/avaliacoes");

    return {
      sucesso: true,
      mensagem:
        "Trabalho restaurado e mantido por mais 60 dias.",
    };
  } catch (erro) {
    console.error(
      "Erro ao restaurar avaliação:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível restaurar o trabalho.",
    };
  }
}

export async function excluirAvaliacaoAgora(
  id: string,
): Promise<ExcluirAvaliacaoActionState> {
  await exigirUsuarioAutenticado();

  try {
    const resultado =
      await excluirAvaliacaoDefinitivamente(id);

    revalidatePath("/");
    revalidatePath("/avaliacoes");

    return resultado.excluida
      ? {
          sucesso: true,
          mensagem:
            "Trabalho e dados sem utilização foram excluídos definitivamente.",
        }
      : {
          sucesso: false,
          mensagem:
            "O trabalho não foi encontrado.",
        };
  } catch (erro) {
    console.error(
      "Erro ao excluir avaliação definitivamente:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível excluir definitivamente o trabalho.",
    };
  }
}
