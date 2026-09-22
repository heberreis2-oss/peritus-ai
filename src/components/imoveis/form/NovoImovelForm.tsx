"use client";

import {
  atualizarImovel,
  criarImovel,
  type ImovelActionState,
} from "@/actions/imovel";
import Link from "next/link";
import {
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import Areas from "./Areas";
import Caracteristicas from "./Caracteristicas";
import { formularioInicial } from "./constantes";
import DadosGerais from "./DadosGerais";
import Endereco from "./Endereco";
import Geolocalizacao from "./Geolocalizacao";
import { useGeocodificacao } from "./hooks/useGeocodificacao";
import InformacoesAdicionais from "./InformacoesAdicionais";
import type {
  AtualizarCampo,
  ClienteOption,
  ImovelFormData,
  StatusMensagem,
} from "./tipos";
import {
  converterCoordenada,
  formatarCep,
  mensagemErroGeolocalizacao,
  somenteNumeros,
} from "./utilitarios";

type NovoImovelFormProps = {
  clientes: ClienteOption[];
  initialData?: ImovelFormData;
  modo?: "novo" | "editar";
  clienteIdInicial?: string;
  returnTo?: string;
};

type ViaCepResposta = {
  cep?: string;
  logradouro?: string;
  complemento?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
  erro?: boolean;
};

const estadoInicial: ImovelActionState = {
  sucesso: false,
  mensagem: "",
};

const ATRASO_GEOCODIFICACAO_MS = 1200;

export default function NovoImovelForm({
  clientes,
  initialData,
  modo = "novo",
  clienteIdInicial = "",
  returnTo = "",
}: NovoImovelFormProps) {
  const [formData, setFormData] =
    useState<ImovelFormData>(() => {
      if (initialData) {
        return initialData;
      }

      return {
        ...formularioInicial,
        clienteId:
          clienteIdInicial,
      };
    });

  const [consultandoCep, setConsultandoCep] =
    useState(false);

  const [statusCep, setStatusCep] =
    useState<StatusMensagem>(null);

  const [
    capturandoLocalizacao,
    setCapturandoLocalizacao,
  ] = useState(false);

  const [
    geocodificandoEndereco,
    setGeocodificandoEndereco,
  ] = useState(false);

  const [
    precisaoLocalizacao,
    setPrecisaoLocalizacao,
  ] = useState<number | null>(null);

  const [
    statusLocalizacao,
    setStatusLocalizacao,
  ] = useState<StatusMensagem>(null);

  const ultimaConsultaGeocodificacao =
    useRef("");

  const { localizar } = useGeocodificacao();

  const action =
    modo === "editar" && initialData?.id
      ? atualizarImovel.bind(null, initialData.id)
      : criarImovel;

  const [estado, formAction, pendente] =
    useActionState(action, estadoInicial);

  const atualizarCampo: AtualizarCampo = (
    campo,
    valor,
  ) => {
    setFormData((dadosAtuais) => ({
      ...dadosAtuais,
      [campo]: valor,
    }));

    if (
      campo === "latitude" ||
      campo === "longitude"
    ) {
      setPrecisaoLocalizacao(null);
      setStatusLocalizacao(null);
    }
  };

  function atualizarCep(valor: string) {
    const cepFormatado = formatarCep(valor);

    setFormData((dadosAtuais) => ({
      ...dadosAtuais,
      cep: cepFormatado,
    }));

    setStatusCep(null);
  }

  async function buscarCep() {
    const cepNumerico = somenteNumeros(
      formData.cep,
    );

    if (cepNumerico.length !== 8) {
      setStatusCep({
        tipo: "erro",
        mensagem:
          "Informe um CEP com 8 dígitos.",
      });
      return;
    }

    setConsultandoCep(true);
    setStatusCep({
      tipo: "info",
      mensagem: "Consultando o CEP...",
    });

    try {
      const resposta = await fetch(
        `https://viacep.com.br/ws/${cepNumerico}/json/`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          cache: "no-store",
        },
      );

      if (!resposta.ok) {
        throw new Error(
          "Não foi possível consultar o CEP.",
        );
      }

      const dados =
        (await resposta.json()) as ViaCepResposta;

      if (dados.erro) {
        setStatusCep({
          tipo: "erro",
          mensagem:
            "CEP não encontrado. Confira os números informados.",
        });
        return;
      }

      setFormData((dadosAtuais) => ({
        ...dadosAtuais,
        cep: formatarCep(
          dados.cep ?? cepNumerico,
        ),
        logradouro:
          dados.logradouro?.trim() ||
          dadosAtuais.logradouro,
        complemento:
          dados.complemento?.trim() ||
          dadosAtuais.complemento,
        bairro:
          dados.bairro?.trim() ||
          dadosAtuais.bairro,
        cidade:
          dados.localidade?.trim() ||
          dadosAtuais.cidade,
        estado:
          dados.uf?.trim() ||
          dadosAtuais.estado,
      }));

      ultimaConsultaGeocodificacao.current = "";

      setStatusCep({
        tipo: "sucesso",
        mensagem:
          "Endereço preenchido com os dados do CEP.",
      });
    } catch (erro) {
      console.error(
        "Erro ao consultar CEP:",
        erro,
      );

      setStatusCep({
        tipo: "erro",
        mensagem:
          "Não foi possível consultar o CEP agora. Tente novamente.",
      });
    } finally {
      setConsultandoCep(false);
    }
  }

  useEffect(() => {
    const logradouro =
      formData.logradouro.trim();
    const numero = formData.numero.trim();
    const bairro = formData.bairro.trim();
    const cidade = formData.cidade.trim();
    const estado = formData.estado.trim();
    const cep = formData.cep.trim();

    const enderecoMinimoPreenchido =
      Boolean(cidade) &&
      Boolean(estado) &&
      Boolean(logradouro || cep) &&
      Boolean(numero);

    if (!enderecoMinimoPreenchido) {
      return;
    }

    const chaveConsulta = [
      logradouro,
      numero,
      bairro,
      cidade,
      estado,
      somenteNumeros(cep),
    ]
      .map((valor) => valor.toLowerCase())
      .join("|");

    if (
      chaveConsulta ===
      ultimaConsultaGeocodificacao.current
    ) {
      return;
    }

    let efeitoCancelado = false;

    const temporizador = window.setTimeout(
      async () => {
        setGeocodificandoEndereco(true);
        setPrecisaoLocalizacao(null);
        setStatusLocalizacao({
          tipo: "info",
          mensagem:
            "Localizando automaticamente o imóvel pelo endereço...",
        });

        try {
          const resultado = await localizar({
            logradouro,
            numero,
            bairro,
            cidade,
            estado,
            cep,
          });

          if (efeitoCancelado) {
            return;
          }

          if (
            !resultado ||
            !resultado.sucesso ||
            resultado.latitude === undefined ||
            resultado.longitude === undefined
          ) {
            throw new Error(
              resultado?.mensagem ||
                "Não foi possível localizar o endereço.",
            );
          }

          setFormData((dadosAtuais) => ({
            ...dadosAtuais,
            latitude:
              resultado.latitude.toFixed(7),
            longitude:
              resultado.longitude.toFixed(7),
          }));

          ultimaConsultaGeocodificacao.current =
            chaveConsulta;

          setStatusLocalizacao({
            tipo: "sucesso",
            mensagem:
              resultado.enderecoFormatado
                ? `Localização encontrada: ${resultado.enderecoFormatado}`
                : "Localização encontrada automaticamente. Confirme o marcador no mapa.",
          });
        } catch (erro) {
          if (efeitoCancelado) {
            return;
          }

          console.error(
            "Erro na geocodificação automática:",
            erro,
          );

          setStatusLocalizacao({
            tipo: "erro",
            mensagem:
              erro instanceof Error
                ? erro.message
                : "Não foi possível localizar o endereço. Use o GPS ou informe as coordenadas manualmente.",
          });
        } finally {
          if (!efeitoCancelado) {
            setGeocodificandoEndereco(false);
          }
        }
      },
      ATRASO_GEOCODIFICACAO_MS,
    );

    return () => {
      efeitoCancelado = true;
      window.clearTimeout(temporizador);
    };
  }, [
    formData.logradouro,
    formData.numero,
    formData.bairro,
    formData.cidade,
    formData.estado,
    formData.cep,
    localizar,
  ]);

  function obterLocalizacaoAtual() {
    if (!("geolocation" in navigator)) {
      setStatusLocalizacao({
        tipo: "erro",
        mensagem:
          "A geolocalização não está disponível neste navegador.",
      });
      return;
    }

    setCapturandoLocalizacao(true);
    setPrecisaoLocalizacao(null);
    setStatusLocalizacao({
      tipo: "info",
      mensagem:
        "Obtendo a localização atual...",
    });

    navigator.geolocation.getCurrentPosition(
      (posicao) => {
        const latitude =
          posicao.coords.latitude.toFixed(7);

        const longitude =
          posicao.coords.longitude.toFixed(7);

        setFormData((dadosAtuais) => ({
          ...dadosAtuais,
          latitude,
          longitude,
        }));

        ultimaConsultaGeocodificacao.current = [
          formData.logradouro.trim(),
          formData.numero.trim(),
          formData.bairro.trim(),
          formData.cidade.trim(),
          formData.estado.trim(),
          somenteNumeros(formData.cep),
        ]
          .map((valor) => valor.toLowerCase())
          .join("|");

        setPrecisaoLocalizacao(
          posicao.coords.accuracy,
        );

        setStatusLocalizacao({
          tipo: "sucesso",
          mensagem:
            "Localização capturada com sucesso pelo GPS.",
        });

        setCapturandoLocalizacao(false);
      },
      (erro) => {
        setStatusLocalizacao({
          tipo: "erro",
          mensagem:
            mensagemErroGeolocalizacao(erro),
        });

        setCapturandoLocalizacao(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );
  }

  const latitudeNumero = converterCoordenada(
    formData.latitude,
  );

  const longitudeNumero = converterCoordenada(
    formData.longitude,
  );

  const coordenadasValidas =
    latitudeNumero !== null &&
    longitudeNumero !== null &&
    latitudeNumero >= -90 &&
    latitudeNumero <= 90 &&
    longitudeNumero >= -180 &&
    longitudeNumero <= 180;

  const googleMapsUrl = useMemo(() => {
    if (!coordenadasValidas) {
      return "";
    }

    return `https://www.google.com/maps?q=${latitudeNumero},${longitudeNumero}`;
  }, [
    coordenadasValidas,
    latitudeNumero,
    longitudeNumero,
  ]);

  const cancelHref =
    modo === "editar" && initialData?.id
      ? `/imoveis/${initialData.id}`
      : returnTo || "/imoveis";

  return (
    <form
      action={formAction}
      className="space-y-6"
    >
      <input
        type="hidden"
        name="returnTo"
        value={returnTo}
      />

      {estado.mensagem && (
        <div
          role={
            estado.sucesso ? "status" : "alert"
          }
          className={
            estado.sucesso
              ? "rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              : "rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          }
        >
          {estado.mensagem}
        </div>
      )}

      <DadosGerais
        formData={formData}
        clientes={clientes}
        erros={estado.erros}
        atualizarCampo={atualizarCampo}
      />

      <Endereco
        formData={formData}
        erros={estado.erros}
        atualizarCampo={atualizarCampo}
        atualizarCep={atualizarCep}
        buscarCep={buscarCep}
        consultandoCep={consultandoCep}
        statusCep={statusCep}
      />

      <Geolocalizacao
        formData={formData}
        erros={estado.erros}
        atualizarCampo={atualizarCampo}
        obterLocalizacaoAtual={
          obterLocalizacaoAtual
        }
        capturandoLocalizacao={
          capturandoLocalizacao ||
          geocodificandoEndereco
        }
        precisaoLocalizacao={
          precisaoLocalizacao
        }
        statusLocalizacao={
          statusLocalizacao
        }
        coordenadasValidas={
          coordenadasValidas
        }
        googleMapsUrl={googleMapsUrl}
      />

      <Areas
        formData={formData}
        erros={estado.erros}
        atualizarCampo={atualizarCampo}
      />

      <Caracteristicas
        formData={formData}
        erros={estado.erros}
        atualizarCampo={atualizarCampo}
      />

      <InformacoesAdicionais
        formData={formData}
        erros={estado.erros}
        atualizarCampo={atualizarCampo}
      />

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href={cancelHref}
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Cancelar
        </Link>

        <button
          type="submit"
          disabled={
            pendente ||
            consultandoCep ||
            capturandoLocalizacao ||
            geocodificandoEndereco
          }
          className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pendente
            ? "Salvando..."
            : modo === "editar"
              ? "Salvar alterações"
              : "Salvar imóvel"}
        </button>
      </div>
    </form>
  );
}