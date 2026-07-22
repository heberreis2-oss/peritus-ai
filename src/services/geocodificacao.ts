export type ResultadoGeocodificacao =
  | {
      sucesso: true;
      latitude: number;
      longitude: number;
      enderecoFormatado?: string;
      confianca?: number;
      mensagem?: string;
    }
  | {
      sucesso: false;
      mensagem: string;
      latitude?: undefined;
      longitude?: undefined;
      enderecoFormatado?: undefined;
      confianca?: undefined;
    };

export interface ParametrosGeocodificacao {
  logradouro: string;
  numero?: string;
  bairro?: string;
  cidade: string;
  estado: string;
  cep?: string;
}

type RespostaApiGeocodificacao = {
  sucesso?: boolean;
  latitude?: number | string;
  longitude?: number | string;
  enderecoFormatado?: string;
  confianca?: number | string;
  mensagem?: string;
};

export async function geocodificar(
  dados: ParametrosGeocodificacao,
): Promise<ResultadoGeocodificacao> {
  const params = new URLSearchParams();

  params.set("logradouro", dados.logradouro.trim());
  params.set("cidade", dados.cidade.trim());
  params.set("estado", dados.estado.trim());

  if (dados.numero?.trim()) {
    params.set("numero", dados.numero.trim());
  }

  if (dados.bairro?.trim()) {
    params.set("bairro", dados.bairro.trim());
  }

  if (dados.cep?.trim()) {
    params.set("cep", dados.cep.trim());
  }

  try {
    const resposta = await fetch(
      `/api/geocodificacao?${params.toString()}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
      },
    );

    const resultado =
      (await resposta.json()) as RespostaApiGeocodificacao;

    if (!resposta.ok || resultado.sucesso !== true) {
      return {
        sucesso: false,
        mensagem:
          resultado.mensagem ??
          "Não foi possível localizar o endereço.",
      };
    }

    const latitude = Number(resultado.latitude);
    const longitude = Number(resultado.longitude);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      return {
        sucesso: false,
        mensagem:
          "O serviço de geocodificação retornou coordenadas inválidas.",
      };
    }

    if (
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return {
        sucesso: false,
        mensagem:
          "O serviço de geocodificação retornou coordenadas fora dos limites válidos.",
      };
    }

    const confianca =
      resultado.confianca !== undefined
        ? Number(resultado.confianca)
        : undefined;

    return {
      sucesso: true,
      latitude,
      longitude,
      enderecoFormatado:
        resultado.enderecoFormatado,
      confianca: Number.isFinite(confianca)
        ? confianca
        : undefined,
      mensagem: resultado.mensagem,
    };
  } catch (erro) {
    console.error(
      "Erro ao consultar a geocodificação:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível consultar o serviço de geocodificação.",
    };
  }
}