"use server";

import { TipoImovel } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const campoTextoOpcional = z
  .string()
  .trim()
  .transform((valor) =>
    valor === "" ? undefined : valor,
  )
  .optional();

const campoDataOpcional = z
  .string()
  .trim()
  .transform((valor) => (valor === "" ? undefined : valor))
  .refine(
    (valor) => valor === undefined || /^\d{4}-\d{2}-\d{2}$/.test(valor),
    { message: "Informe uma data válida." },
  )
  .optional();

const campoDecimalOpcional = z
  .string()
  .trim()
  .transform((valor) =>
    valor === "" ? undefined : valor,
  )
  .refine(
    (valor) => {
      if (valor === undefined) {
        return true;
      }

      const numero = Number(
        valor.replace(",", "."),
      );

      return (
        Number.isFinite(numero) &&
        numero >= 0
      );
    },
    {
      message: "Informe um número válido.",
    },
  )
  .optional();

const campoInteiroOpcional = z
  .string()
  .trim()
  .transform((valor) =>
    valor === "" ? undefined : valor,
  )
  .refine(
    (valor) => {
      if (valor === undefined) {
        return true;
      }

      const numero = Number(valor);

      return (
        Number.isInteger(numero) &&
        numero >= 0
      );
    },
    {
      message:
        "Informe um número inteiro válido.",
    },
  )
  .optional();

const latitudeOpcional = z
  .string()
  .trim()
  .transform((valor) =>
    valor === "" ? undefined : valor,
  )
  .refine(
    (valor) => {
      if (valor === undefined) {
        return true;
      }

      const numero = Number(
        valor.replace(",", "."),
      );

      return (
        Number.isFinite(numero) &&
        numero >= -90 &&
        numero <= 90
      );
    },
    {
      message:
        "A latitude deve estar entre -90 e 90.",
    },
  )
  .optional();

const longitudeOpcional = z
  .string()
  .trim()
  .transform((valor) =>
    valor === "" ? undefined : valor,
  )
  .refine(
    (valor) => {
      if (valor === undefined) {
        return true;
      }

      const numero = Number(
        valor.replace(",", "."),
      );

      return (
        Number.isFinite(numero) &&
        numero >= -180 &&
        numero <= 180
      );
    },
    {
      message:
        "A longitude deve estar entre -180 e 180.",
    },
  )
  .optional();

const anoConstrucaoOpcional = z
  .string()
  .trim()
  .transform((valor) =>
    valor === "" ? undefined : valor,
  )
  .refine(
    (valor) => {
      if (valor === undefined) {
        return true;
      }

      const ano = Number(valor);
      const anoAtual =
        new Date().getFullYear() + 5;

      return (
        Number.isInteger(ano) &&
        ano >= 1500 &&
        ano <= anoAtual
      );
    },
    {
      message:
        "Informe um ano de construção válido.",
    },
  )
  .optional();

const imovelSchema = z.object({
  clienteId: campoTextoOpcional,

  titulo: z
    .string()
    .trim()
    .min(
      3,
      "O título deve possuir pelo menos 3 caracteres.",
    )
    .max(
      150,
      "O título deve possuir no máximo 150 caracteres.",
    ),

  tipo: z.nativeEnum(TipoImovel, {
    message: "Selecione o tipo do imóvel.",
  }),

  finalidade: campoTextoOpcional,

  cep: campoTextoOpcional,
  logradouro: campoTextoOpcional,
  numero: campoTextoOpcional,
  complemento: campoTextoOpcional,
  bairro: campoTextoOpcional,
  cidade: campoTextoOpcional,

  estado: z
    .string()
    .trim()
    .transform((valor) =>
      valor === "" ? undefined : valor,
    )
    .refine(
      (valor) =>
        valor === undefined ||
        valor.length === 2,
      {
        message:
          "Selecione um estado válido.",
      },
    )
    .optional(),

  latitude: latitudeOpcional,
  longitude: longitudeOpcional,

  areaTerreno: campoDecimalOpcional,
  areaConstruida: campoDecimalOpcional,
  areaPrivativa: campoDecimalOpcional,

  quartos: campoInteiroOpcional,
  suites: campoInteiroOpcional,
  banheiros: campoInteiroOpcional,
  vagas: campoInteiroOpcional,
  anoConstrucao: anoConstrucaoOpcional,

  padraoConstrutivo: campoTextoOpcional,
  conservacao: campoTextoOpcional,
  matricula: campoTextoOpcional,
  cnm: campoTextoOpcional,
  cartorioRegistro: campoTextoOpcional,
  titularDocumental: campoTextoOpcional,
  cadastroMunicipal: campoTextoOpcional,
  zonaFiscal: campoTextoOpcional,
  quadra: campoTextoOpcional,
  lote: campoTextoOpcional,
  loteamento: campoTextoOpcional,
  testada: campoDecimalOpcional,
  fundos: campoDecimalOpcional,
  lateralDireita: campoDecimalOpcional,
  lateralEsquerda: campoDecimalOpcional,
  areaConstrucaoPrincipal: campoDecimalOpcional,
  areaConstrucaoComplementar: campoDecimalOpcional,
  areaAverbada: campoDecimalOpcional,
  numeroAverbacao: campoTextoOpcional,
  dataAverbacao: campoDataOpcional,
  conciliacaoDocumental: campoTextoOpcional,
  gravamesInformados: campoTextoOpcional,
  descricao: campoTextoOpcional,
  observacoes: campoTextoOpcional,
});

type ImovelFormFields =
  keyof z.input<typeof imovelSchema>;

export type ImovelActionState = {
  sucesso: boolean;
  mensagem: string;
  erros?: Partial<
    Record<ImovelFormFields, string[]>
  >;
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

function obterDestinoSeguro(
  formData: FormData,
) {
  const returnTo = String(
    formData.get("returnTo") ?? "",
  ).trim();

  if (
    returnTo.startsWith("/") &&
    !returnTo.startsWith("//")
  ) {
    return returnTo;
  }

  return "/imoveis";
}

function obterDadosFormulario(
  formData: FormData,
) {
  return {
    clienteId: obterTexto(
      formData,
      "clienteId",
    ),
    titulo: obterTexto(formData, "titulo"),
    tipo: obterTexto(formData, "tipo"),
    finalidade: obterTexto(
      formData,
      "finalidade",
    ),

    cep: obterTexto(formData, "cep"),
    logradouro: obterTexto(
      formData,
      "logradouro",
    ),
    numero: obterTexto(formData, "numero"),
    complemento: obterTexto(
      formData,
      "complemento",
    ),
    bairro: obterTexto(formData, "bairro"),
    cidade: obterTexto(formData, "cidade"),
    estado: obterTexto(formData, "estado"),

    latitude: obterTexto(
      formData,
      "latitude",
    ),
    longitude: obterTexto(
      formData,
      "longitude",
    ),

    areaTerreno: obterTexto(
      formData,
      "areaTerreno",
    ),
    areaConstruida: obterTexto(
      formData,
      "areaConstruida",
    ),
    areaPrivativa: obterTexto(
      formData,
      "areaPrivativa",
    ),

    quartos: obterTexto(
      formData,
      "quartos",
    ),
    suites: obterTexto(formData, "suites"),
    banheiros: obterTexto(
      formData,
      "banheiros",
    ),
    vagas: obterTexto(formData, "vagas"),
    anoConstrucao: obterTexto(
      formData,
      "anoConstrucao",
    ),

    padraoConstrutivo: obterTexto(
      formData,
      "padraoConstrutivo",
    ),
    conservacao: obterTexto(
      formData,
      "conservacao",
    ),
    matricula: obterTexto(formData, "matricula"),
    cnm: obterTexto(formData, "cnm"),
    cartorioRegistro: obterTexto(formData, "cartorioRegistro"),
    titularDocumental: obterTexto(formData, "titularDocumental"),
    cadastroMunicipal: obterTexto(formData, "cadastroMunicipal"),
    zonaFiscal: obterTexto(formData, "zonaFiscal"),
    quadra: obterTexto(formData, "quadra"),
    lote: obterTexto(formData, "lote"),
    loteamento: obterTexto(formData, "loteamento"),
    testada: obterTexto(formData, "testada"),
    fundos: obterTexto(formData, "fundos"),
    lateralDireita: obterTexto(formData, "lateralDireita"),
    lateralEsquerda: obterTexto(formData, "lateralEsquerda"),
    areaConstrucaoPrincipal: obterTexto(formData, "areaConstrucaoPrincipal"),
    areaConstrucaoComplementar: obterTexto(formData, "areaConstrucaoComplementar"),
    areaAverbada: obterTexto(formData, "areaAverbada"),
    numeroAverbacao: obterTexto(formData, "numeroAverbacao"),
    dataAverbacao: obterTexto(formData, "dataAverbacao"),
    conciliacaoDocumental: obterTexto(formData, "conciliacaoDocumental"),
    gravamesInformados: obterTexto(formData, "gravamesInformados"),
    descricao: obterTexto(
      formData,
      "descricao",
    ),
    observacoes: obterTexto(
      formData,
      "observacoes",
    ),
  };
}

function converterDecimal(valor?: string) {
  if (!valor) {
    return null;
  }

  return valor.replace(",", ".");
}

function converterInteiro(valor?: string) {
  if (!valor) {
    return null;
  }

  return Number(valor);
}

function gerarCodigoImovel() {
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

  return `IMO-${ano}${mes}${dia}-${identificador}`;
}

async function validarCliente(
  clienteId?: string,
): Promise<ImovelActionState | null> {
  if (!clienteId) {
    return null;
  }

  const clienteExiste =
    await prisma.cliente.findUnique({
      where: {
        id: clienteId,
      },
      select: {
        id: true,
      },
    });

  if (clienteExiste) {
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

function montarDadosImovel(
  dados: z.output<typeof imovelSchema>,
) {
  return {
    clienteId: dados.clienteId ?? null,

    titulo: dados.titulo,
    tipo: dados.tipo,
    finalidade: dados.finalidade ?? null,

    cep: dados.cep ?? null,
    logradouro: dados.logradouro ?? null,
    numero: dados.numero ?? null,
    complemento: dados.complemento ?? null,
    bairro: dados.bairro ?? null,
    cidade: dados.cidade ?? null,
    estado: dados.estado ?? null,

    latitude: converterDecimal(
      dados.latitude,
    ),
    longitude: converterDecimal(
      dados.longitude,
    ),

    areaTerreno: converterDecimal(
      dados.areaTerreno,
    ),
    areaConstruida: converterDecimal(
      dados.areaConstruida,
    ),
    areaPrivativa: converterDecimal(
      dados.areaPrivativa,
    ),

    quartos: converterInteiro(
      dados.quartos,
    ),
    suites: converterInteiro(dados.suites),
    banheiros: converterInteiro(
      dados.banheiros,
    ),
    vagas: converterInteiro(dados.vagas),
    anoConstrucao: converterInteiro(
      dados.anoConstrucao,
    ),

    padraoConstrutivo:
      dados.padraoConstrutivo ?? null,
    conservacao: dados.conservacao ?? null,
    matricula: dados.matricula ?? null,
    cnm: dados.cnm ?? null,
    cartorioRegistro: dados.cartorioRegistro ?? null,
    titularDocumental: dados.titularDocumental ?? null,
    cadastroMunicipal: dados.cadastroMunicipal ?? null,
    zonaFiscal: dados.zonaFiscal ?? null,
    quadra: dados.quadra ?? null,
    lote: dados.lote ?? null,
    loteamento: dados.loteamento ?? null,
    testada: converterDecimal(dados.testada),
    fundos: converterDecimal(dados.fundos),
    lateralDireita: converterDecimal(dados.lateralDireita),
    lateralEsquerda: converterDecimal(dados.lateralEsquerda),
    areaConstrucaoPrincipal: converterDecimal(dados.areaConstrucaoPrincipal),
    areaConstrucaoComplementar: converterDecimal(dados.areaConstrucaoComplementar),
    areaAverbada: converterDecimal(dados.areaAverbada),
    numeroAverbacao: dados.numeroAverbacao ?? null,
    dataAverbacao: dados.dataAverbacao
      ? new Date(`${dados.dataAverbacao}T12:00:00.000Z`)
      : null,
    conciliacaoDocumental: dados.conciliacaoDocumental ?? null,
    gravamesInformados: dados.gravamesInformados ?? null,
    descricao: dados.descricao ?? null,
    observacoes: dados.observacoes ?? null,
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

export async function criarImovel(
  _estadoAnterior: ImovelActionState,
  formData: FormData,
): Promise<ImovelActionState> {
  await exigirUsuarioAutenticado();

  const destinoDepoisDeSalvar =
    obterDestinoSeguro(formData);

  const resultado = imovelSchema.safeParse(
    obterDadosFormulario(formData),
  );

  if (!resultado.success) {
    return {
      sucesso: false,
      mensagem:
        "Existem campos inválidos. Verifique os dados informados.",
      erros:
        resultado.error.flatten().fieldErrors,
    };
  }

  const dados = resultado.data;

  try {
    const erroCliente =
      await validarCliente(dados.clienteId);

    if (erroCliente) {
      return erroCliente;
    }

    await prisma.imovel.create({
      data: {
        codigo: gerarCodigoImovel(),
        ...montarDadosImovel(dados),
      },
    });
  } catch (erro) {
    console.error(
      "Erro ao cadastrar imóvel:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível cadastrar o imóvel. Tente novamente.",
    };
  }

  revalidatePath("/imoveis");
  revalidatePath(
    destinoDepoisDeSalvar,
  );
  revalidatePath("/");

  redirect(
    destinoDepoisDeSalvar,
  );
}

export async function atualizarImovel(
  id: string,
  _estadoAnterior: ImovelActionState,
  formData: FormData,
): Promise<ImovelActionState> {
  await exigirUsuarioAutenticado();

  if (!id) {
    return {
      sucesso: false,
      mensagem:
        "Não foi possível identificar o imóvel.",
    };
  }

  const resultado = imovelSchema.safeParse(
    obterDadosFormulario(formData),
  );

  if (!resultado.success) {
    return {
      sucesso: false,
      mensagem:
        "Existem campos inválidos. Verifique os dados informados.",
      erros:
        resultado.error.flatten().fieldErrors,
    };
  }

  const dados = resultado.data;

  try {
    const imovelExiste =
      await prisma.imovel.findUnique({
        where: {
          id,
        },
        select: {
          id: true,
        },
      });

    if (!imovelExiste) {
      return {
        sucesso: false,
        mensagem:
          "O imóvel que você tentou editar não foi encontrado.",
      };
    }

    const erroCliente =
      await validarCliente(dados.clienteId);

    if (erroCliente) {
      return erroCliente;
    }

    await prisma.imovel.update({
      where: {
        id,
      },
      data: montarDadosImovel(dados),
    });
  } catch (erro) {
    console.error(
      "Erro ao atualizar imóvel:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível atualizar o imóvel. Tente novamente.",
    };
  }

  revalidatePath("/imoveis");
  revalidatePath(`/imoveis/${id}`);
  revalidatePath(`/imoveis/${id}/editar`);

  redirect(`/imoveis/${id}`);
}
