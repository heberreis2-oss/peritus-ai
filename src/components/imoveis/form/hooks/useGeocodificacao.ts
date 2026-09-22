"use client";

import { useCallback, useState } from "react";
import {
  geocodificar,
  ResultadoGeocodificacao,
} from "@/services/geocodificacao";

interface Parametros {
  logradouro: string;
  numero?: string;
  bairro?: string;
  cidade: string;
  estado: string;
  cep?: string;
}

export function useGeocodificacao() {
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const localizar = useCallback(
    async (dados: Parametros): Promise<ResultadoGeocodificacao | null> => {
      if (!dados.logradouro || !dados.cidade || !dados.estado) {
        return null;
      }

      try {
        setCarregando(true);
        setErro(null);

        const resultado = await geocodificar(dados);

        if (!resultado.sucesso) {
          setErro(
            resultado.mensagem ??
              "Não foi possível localizar o endereço."
          );
        }

        return resultado;
      } catch (e) {
        console.error(e);

        setErro("Erro ao localizar endereço.");

        return null;
      } finally {
        setCarregando(false);
      }
    },
    []
  );

  return {
    localizar,
    carregando,
    erro,
  };
}