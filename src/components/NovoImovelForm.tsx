"use client";

import MapaLocalizacao from "@/components/mapa/MapaLocalizacao";
import {
  atualizarImovel,
  criarImovel,
  type ImovelActionState,
} from "@/actions/imovel";
import FormField from "@/components/ui/FormField";
import SelectInput from "@/components/ui/SelectInput";
import TextArea from "@/components/ui/TextArea";
import TextInput from "@/components/ui/TextInput";
import {
  estadosBrasil,
  tiposImovel,
} from "@/data/imoveis";
import Link from "next/link";
import { useActionState, useState } from "react";

type ClienteOption = {
  id: string;
  codigo: string;
  nome: string;
};

export type ImovelFormData = {
  id?: string;

  clienteId: string;
  titulo: string;
  tipo: string;
  finalidade: string;

  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;

  latitude: string;
  longitude: string;

  areaTerreno: string;
  areaConstruida: string;
  areaPrivativa: string;

  quartos: string;
  suites: string;
  banheiros: string;
  vagas: string;
  anoConstrucao: string;

  padraoConstrutivo: string;
  conservacao: string;
  descricao: string;
  observacoes: string;
};

type NovoImovelFormProps = {
  clientes: ClienteOption[];
  initialData?: ImovelFormData;
  modo?: "novo" | "editar";
};

const estadoInicial: ImovelActionState = {
  sucesso: false,
  mensagem: "",
};

const formularioInicial = {
  clienteId: "",
  titulo: "",
  tipo: "",
  finalidade: "",

  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "",

  latitude: "",
  longitude: "",

  areaTerreno: "",
  areaConstruida: "",
  areaPrivativa: "",

  quartos: "",
  suites: "",
  banheiros: "",
  vagas: "",
  anoConstrucao: "",

  padraoConstrutivo: "",
  conservacao: "",
  descricao: "",
  observacoes: "",
};

const finalidadesImovel = [
  {
    value: "COMPRA_VENDA",
    label: "Compra e venda",
  },
  {
    value: "LOCACAO",
    label: "Locação",
  },
  {
    value: "FINANCIAMENTO",
    label: "Financiamento",
  },
  {
    value: "GARANTIA",
    label: "Garantia",
  },
  {
    value: "JUDICIAL",
    label: "Judicial",
  },
  {
    value: "INVENTARIO",
    label: "Inventário",
  },
  {
    value: "DESAPROPRIACAO",
    label: "Desapropriação",
  },
  {
    value: "OUTRA",
    label: "Outra",
  },
];

const padroesConstrutivos = [
  {
    value: "POPULAR",
    label: "Popular",
  },
  {
    value: "BAIXO",
    label: "Baixo",
  },
  {
    value: "NORMAL",
    label: "Normal",
  },
  {
    value: "ALTO",
    label: "Alto",
  },
  {
    value: "LUXO",
    label: "Luxo",
  },
];

const estadosConservacao = [
  {
    value: "NOVO",
    label: "Novo",
  },
  {
    value: "MUITO_BOM",
    label: "Muito bom",
  },
  {
    value: "BOM",
    label: "Bom",
  },
  {
    value: "REGULAR",
    label: "Regular",
  },
  {
    value: "RUIM",
    label: "Ruim",
  },
  {
    value: "NECESSITA_REFORMA",
    label: "Necessita de reforma",
  },
];

type CampoFormulario = keyof typeof formularioInicial;

type StatusLocalizacao =
  | {
      tipo: "sucesso" | "erro" | "info";
      mensagem: string;
    }
  | null;

type StatusCep =
  | {
      tipo: "sucesso" | "erro" | "info";
      mensagem: string;
    }
  | null;

type ViaCepResposta = {
  cep?: string;
  logradouro?: string;
  complemento?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
  erro?: boolean;
};

function somenteNumeros(valor: string) {
  return valor.replace(/\D/g, "");
}

function formatarCep(valor: string) {
  const numeros = somenteNumeros(valor).slice(0, 8);

  if (numeros.length <= 5) {
    return numeros;
  }

  return `${numeros.slice(0, 5)}-${numeros.slice(5)}`;
}

function converterCoordenada(valor: string) {
  const normalizado = valor.trim().replace(",", ".");

  if (!normalizado) {
    return null;
  }

  const numero = Number(normalizado);

  return Number.isFinite(numero) ? numero : null;
}

function mensagemErroGeolocalizacao(
  erro: GeolocationPositionError,
) {
  switch (erro.code) {
    case erro.PERMISSION_DENIED:
      return "A permissão de localização foi negada. Autorize o acesso à localização no navegador e tente novamente.";

    case erro.POSITION_UNAVAILABLE:
      return "Não foi possível determinar sua localização atual.";

    case erro.TIMEOUT:
      return "O tempo para obter a localização foi excedido. Tente novamente.";

    default:
      return "Não foi possível obter sua localização.";
  }
}

type MensagemErroProps = {
  mensagem?: string;
};

function MensagemErro({ mensagem }: MensagemErroProps) {
  if (!mensagem) {
    return null;
  }

  return (
    <p className="mt-1 text-sm text-red-600">
      {mensagem}
    </p>
  );
}

export default function NovoImovelForm({
  clientes,
  initialData,
  modo = "novo",
}: NovoImovelFormProps) {
  const [formData, setFormData] = useState(
    initialData ?? formularioInicial,
  );
  const [capturandoLocalizacao, setCapturandoLocalizacao] =
    useState(false);
  const [precisaoLocalizacao, setPrecisaoLocalizacao] =
    useState<number | null>(null);
  const [statusLocalizacao, setStatusLocalizacao] =
    useState<StatusLocalizacao>(null);
  const [consultandoCep, setConsultandoCep] =
    useState(false);
  const [statusCep, setStatusCep] =
    useState<StatusCep>(null);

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

  const googleMapsUrl = coordenadasValidas
    ? `https://www.google.com/maps?q=${latitudeNumero},${longitudeNumero}`
    : "";

  const action =
    modo === "editar" && initialData?.id
      ? atualizarImovel.bind(null, initialData.id)
      : criarImovel;

  const [estado, formAction, pendente] = useActionState(
    action,
    estadoInicial,
  );

  const clientesOptions = clientes.map((cliente) => ({
    value: cliente.id,
    label: `${cliente.codigo} — ${cliente.nome}`,
  }));

  function atualizarCampo(
    campo: CampoFormulario,
    valor: string,
  ) {
    setFormData((dadosAtuais) => ({
      ...dadosAtuais,
      [campo]: valor,
    }));
  }

  async function buscarCep(cepInformado?: string) {
    const cep = somenteNumeros(
      cepInformado ?? formData.cep,
    );

    setStatusCep(null);

    if (cep.length !== 8) {
      setStatusCep({
        tipo: "erro",
        mensagem: "Informe um CEP com 8 dígitos.",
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
        `https://viacep.com.br/ws/${cep}/json/`,
      );

      if (!resposta.ok) {
        throw new Error("Falha ao consultar o CEP.");
      }

      const dados = (await resposta.json()) as ViaCepResposta;

      if (dados.erro) {
        setStatusCep({
          tipo: "erro",
          mensagem: "CEP não encontrado.",
        });
        return;
      }

      setFormData((dadosAtuais) => ({
        ...dadosAtuais,
        cep: formatarCep(dados.cep ?? cep),
        logradouro:
          dados.logradouro?.trim() ||
          dadosAtuais.logradouro,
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

      setStatusCep({
        tipo: "sucesso",
        mensagem:
          "Endereço preenchido com os dados encontrados.",
      });
    } catch {
      setStatusCep({
        tipo: "erro",
        mensagem:
          "Não foi possível consultar o CEP agora. Verifique sua conexão e tente novamente.",
      });
    } finally {
      setConsultandoCep(false);
    }
  }

  function atualizarCep(valor: string) {
    const cepFormatado = formatarCep(valor);

    atualizarCampo("cep", cepFormatado);
    setStatusCep(null);

    if (somenteNumeros(cepFormatado).length === 8) {
      void buscarCep(cepFormatado);
    }
  }

  function atualizarLocalizacaoPeloMapa(
    latitude: number,
    longitude: number,
  ) {
    setFormData((dadosAtuais) => ({
      ...dadosAtuais,
      latitude: latitude.toFixed(7),
      longitude: longitude.toFixed(7),
    }));

    setPrecisaoLocalizacao(null);
    setStatusLocalizacao({
      tipo: "sucesso",
      mensagem:
        "Coordenadas atualizadas pelo mapa interativo.",
    });
  }

  function obterLocalizacaoAtual() {
    setStatusLocalizacao(null);
    setPrecisaoLocalizacao(null);

    if (!("geolocation" in navigator)) {
      setStatusLocalizacao({
        tipo: "erro",
        mensagem:
          "Este navegador não oferece suporte à localização geográfica.",
      });
      return;
    }

    setCapturandoLocalizacao(true);
    setStatusLocalizacao({
      tipo: "info",
      mensagem: "Obtendo sua localização atual...",
    });

    navigator.geolocation.getCurrentPosition(
      (posicao) => {
        const {
          latitude,
          longitude,
          accuracy,
        } = posicao.coords;

        setFormData((dadosAtuais) => ({
          ...dadosAtuais,
          latitude: latitude.toFixed(7),
          longitude: longitude.toFixed(7),
        }));

        setPrecisaoLocalizacao(accuracy);
        setCapturandoLocalizacao(false);
        setStatusLocalizacao({
          tipo: "sucesso",
          mensagem: "Localização capturada com sucesso.",
        });
      },
      (erro) => {
        setCapturandoLocalizacao(false);
        setStatusLocalizacao({
          tipo: "erro",
          mensagem: mensagemErroGeolocalizacao(erro),
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );
  }

  return (
    <form action={formAction} className="space-y-6">
      {estado.mensagem && !estado.sucesso && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {estado.mensagem}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">
          Dados gerais
        </h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField
              label="Cliente"
              htmlFor="clienteId"
            >
              <SelectInput
                id="clienteId"
                name="clienteId"
                value={formData.clienteId}
                onChange={(valor) =>
                  atualizarCampo("clienteId", valor)
                }
                options={clientesOptions}
                placeholder="Selecione um cliente"
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.clienteId?.[0]}
            />
          </div>

          <div className="sm:col-span-2">
            <FormField
              label="Título do imóvel"
              htmlFor="titulo"
              required
            >
              <TextInput
                id="titulo"
                name="titulo"
                value={formData.titulo}
                onChange={(valor) =>
                  atualizarCampo("titulo", valor)
                }
                placeholder="Ex.: Casa residencial no Centro"
                required
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.titulo?.[0]}
            />
          </div>

          <div>
            <FormField
              label="Tipo do imóvel"
              htmlFor="tipo"
              required
            >
              <SelectInput
                id="tipo"
                name="tipo"
                value={formData.tipo}
                onChange={(valor) =>
                  atualizarCampo("tipo", valor)
                }
                options={tiposImovel}
                placeholder="Selecione o tipo"
                required
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.tipo?.[0]}
            />
          </div>

          <div>
            <FormField
              label="Finalidade"
              htmlFor="finalidade"
            >
              <SelectInput
                id="finalidade"
                name="finalidade"
                value={formData.finalidade}
                onChange={(valor) =>
                  atualizarCampo("finalidade", valor)
                }
                options={finalidadesImovel}
                placeholder="Selecione a finalidade"
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.finalidade?.[0]}
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">
          Endereço
        </h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FormField label="CEP" htmlFor="cep">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="flex-1">
                  <TextInput
                    id="cep"
                    name="cep"
                    value={formData.cep}
                    onChange={atualizarCep}
                    placeholder="00000-000"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => void buscarCep()}
                  disabled={consultandoCep}
                  className="inline-flex items-center justify-center rounded-lg border border-blue-300 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-800 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {consultandoCep
                    ? "Consultando..."
                    : "Buscar CEP"}
                </button>
              </div>
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.cep?.[0]}
            />

            {statusCep && (
              <div
                role={
                  statusCep.tipo === "erro"
                    ? "alert"
                    : "status"
                }
                className={
                  statusCep.tipo === "sucesso"
                    ? "mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
                    : statusCep.tipo === "erro"
                      ? "mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
                      : "mt-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800"
                }
              >
                {statusCep.mensagem}
              </div>
            )}
          </div>

          <div>
            <FormField
              label="Logradouro"
              htmlFor="logradouro"
            >
              <TextInput
                id="logradouro"
                name="logradouro"
                value={formData.logradouro}
                onChange={(valor) =>
                  atualizarCampo("logradouro", valor)
                }
                placeholder="Rua, avenida, estrada..."
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.logradouro?.[0]}
            />
          </div>

          <div>
            <FormField
              label="Número"
              htmlFor="numero"
            >
              <TextInput
                id="numero"
                name="numero"
                value={formData.numero}
                onChange={(valor) =>
                  atualizarCampo("numero", valor)
                }
                placeholder="Número"
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.numero?.[0]}
            />
          </div>

          <div>
            <FormField
              label="Complemento"
              htmlFor="complemento"
            >
              <TextInput
                id="complemento"
                name="complemento"
                value={formData.complemento}
                onChange={(valor) =>
                  atualizarCampo("complemento", valor)
                }
                placeholder="Apartamento, bloco, lote..."
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.complemento?.[0]}
            />
          </div>

          <div>
            <FormField
              label="Bairro"
              htmlFor="bairro"
            >
              <TextInput
                id="bairro"
                name="bairro"
                value={formData.bairro}
                onChange={(valor) =>
                  atualizarCampo("bairro", valor)
                }
                placeholder="Bairro"
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.bairro?.[0]}
            />
          </div>

          <div>
            <FormField
              label="Cidade"
              htmlFor="cidade"
            >
              <TextInput
                id="cidade"
                name="cidade"
                value={formData.cidade}
                onChange={(valor) =>
                  atualizarCampo("cidade", valor)
                }
                placeholder="Cidade"
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.cidade?.[0]}
            />
          </div>

          <div>
            <FormField
              label="Estado"
              htmlFor="estado"
            >
              <SelectInput
                id="estado"
                name="estado"
                value={formData.estado}
                onChange={(valor) =>
                  atualizarCampo("estado", valor)
                }
                options={estadosBrasil}
                placeholder="Selecione o estado"
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.estado?.[0]}
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-slate-900">
            Localização geográfica
          </h3>

          <p className="mt-1 text-sm text-slate-600">
            Informe as coordenadas manualmente ou capture a
            localização atual do dispositivo.
          </p>
        </div>

        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <FormField
                label="Latitude"
                htmlFor="latitude"
              >
                <TextInput
                  id="latitude"
                  name="latitude"
                  value={formData.latitude}
                  onChange={(valor) =>
                    atualizarCampo("latitude", valor)
                  }
                  placeholder="Ex.: -23.5505200"
                />
              </FormField>

              <MensagemErro
                mensagem={estado.erros?.latitude?.[0]}
              />
            </div>

            <div>
              <FormField
                label="Longitude"
                htmlFor="longitude"
              >
                <TextInput
                  id="longitude"
                  name="longitude"
                  value={formData.longitude}
                  onChange={(valor) =>
                    atualizarCampo("longitude", valor)
                  }
                  placeholder="Ex.: -46.6333080"
                />
              </FormField>

              <MensagemErro
                mensagem={estado.erros?.longitude?.[0]}
              />
            </div>
          </div>

          {(formData.latitude || formData.longitude) &&
            !coordenadasValidas && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                Informe uma latitude entre -90 e 90 e uma
                longitude entre -180 e 180.
              </div>
            )}

          {coordenadasValidas && (
            <MapaLocalizacao
              latitude={latitudeNumero}
              longitude={longitudeNumero}
              onLocalizacaoChange={
                atualizarLocalizacaoPeloMapa
              }
            />
          )}

          {!coordenadasValidas && (
            <div className="flex min-h-56 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 text-center">
              <p className="max-w-md text-sm leading-6 text-slate-600">
                Informe coordenadas válidas ou use o botão
                de localização atual para exibir o mapa
                interativo.
              </p>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={obterLocalizacaoAtual}
              disabled={capturandoLocalizacao}
              className="inline-flex items-center justify-center rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {capturandoLocalizacao
                ? "Obtendo localização..."
                : "📍 Obter localização atual"}
            </button>

            {coordenadasValidas && (
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-lg border border-blue-300 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-800 transition hover:bg-blue-100"
              >
                🗺 Abrir no Google Maps
              </a>
            )}
          </div>

          {precisaoLocalizacao !== null && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              <span className="font-semibold">
                Precisão estimada:
              </span>{" "}
              {precisaoLocalizacao < 1000
                ? `${Math.round(
                    precisaoLocalizacao,
                  )} metros`
                : `${(
                    precisaoLocalizacao / 1000
                  ).toFixed(2)} km`}
            </div>
          )}

          {statusLocalizacao && (
            <div
              role={
                statusLocalizacao.tipo === "erro"
                  ? "alert"
                  : "status"
              }
              className={
                statusLocalizacao.tipo === "sucesso"
                  ? "rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                  : statusLocalizacao.tipo === "erro"
                    ? "rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                    : "rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800"
              }
            >
              {statusLocalizacao.mensagem}
            </div>
          )}

          <p className="text-xs leading-5 text-slate-500">
            A captura depende da permissão do navegador e
            normalmente exige acesso por HTTPS ou localhost.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">
          Áreas
        </h3>

        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <FormField
              label="Área do terreno (m²)"
              htmlFor="areaTerreno"
            >
              <TextInput
                id="areaTerreno"
                name="areaTerreno"
                value={formData.areaTerreno}
                onChange={(valor) =>
                  atualizarCampo("areaTerreno", valor)
                }
                placeholder="Ex.: 300,00"
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.areaTerreno?.[0]}
            />
          </div>

          <div>
            <FormField
              label="Área construída (m²)"
              htmlFor="areaConstruida"
            >
              <TextInput
                id="areaConstruida"
                name="areaConstruida"
                value={formData.areaConstruida}
                onChange={(valor) =>
                  atualizarCampo(
                    "areaConstruida",
                    valor,
                  )
                }
                placeholder="Ex.: 180,00"
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros?.areaConstruida?.[0]
              }
            />
          </div>

          <div>
            <FormField
              label="Área privativa (m²)"
              htmlFor="areaPrivativa"
            >
              <TextInput
                id="areaPrivativa"
                name="areaPrivativa"
                value={formData.areaPrivativa}
                onChange={(valor) =>
                  atualizarCampo("areaPrivativa", valor)
                }
                placeholder="Ex.: 120,00"
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.areaPrivativa?.[0]}
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">
          Características
        </h3>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <FormField
              label="Quartos"
              htmlFor="quartos"
            >
              <TextInput
                id="quartos"
                name="quartos"
                value={formData.quartos}
                onChange={(valor) =>
                  atualizarCampo("quartos", valor)
                }
                placeholder="0"
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.quartos?.[0]}
            />
          </div>

          <div>
            <FormField
              label="Suítes"
              htmlFor="suites"
            >
              <TextInput
                id="suites"
                name="suites"
                value={formData.suites}
                onChange={(valor) =>
                  atualizarCampo("suites", valor)
                }
                placeholder="0"
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.suites?.[0]}
            />
          </div>

          <div>
            <FormField
              label="Banheiros"
              htmlFor="banheiros"
            >
              <TextInput
                id="banheiros"
                name="banheiros"
                value={formData.banheiros}
                onChange={(valor) =>
                  atualizarCampo("banheiros", valor)
                }
                placeholder="0"
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.banheiros?.[0]}
            />
          </div>

          <div>
            <FormField label="Vagas" htmlFor="vagas">
              <TextInput
                id="vagas"
                name="vagas"
                value={formData.vagas}
                onChange={(valor) =>
                  atualizarCampo("vagas", valor)
                }
                placeholder="0"
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.vagas?.[0]}
            />
          </div>

          <div>
            <FormField
              label="Ano de construção"
              htmlFor="anoConstrucao"
            >
              <TextInput
                id="anoConstrucao"
                name="anoConstrucao"
                value={formData.anoConstrucao}
                onChange={(valor) =>
                  atualizarCampo(
                    "anoConstrucao",
                    valor,
                  )
                }
                placeholder="Ex.: 2018"
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.anoConstrucao?.[0]}
            />
          </div>

          <div>
            <FormField
              label="Padrão construtivo"
              htmlFor="padraoConstrutivo"
            >
              <SelectInput
                id="padraoConstrutivo"
                name="padraoConstrutivo"
                value={formData.padraoConstrutivo}
                onChange={(valor) =>
                  atualizarCampo(
                    "padraoConstrutivo",
                    valor,
                  )
                }
                options={padroesConstrutivos}
                placeholder="Selecione o padrão"
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros?.padraoConstrutivo?.[0]
              }
            />
          </div>

          <div>
            <FormField
              label="Estado de conservação"
              htmlFor="conservacao"
            >
              <SelectInput
                id="conservacao"
                name="conservacao"
                value={formData.conservacao}
                onChange={(valor) =>
                  atualizarCampo("conservacao", valor)
                }
                options={estadosConservacao}
                placeholder="Selecione a conservação"
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.conservacao?.[0]}
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">
          Informações adicionais
        </h3>

        <div className="space-y-5">
          <div>
            <FormField
              label="Descrição do imóvel"
              htmlFor="descricao"
            >
              <TextArea
                id="descricao"
                name="descricao"
                value={formData.descricao}
                onChange={(valor) =>
                  atualizarCampo("descricao", valor)
                }
                placeholder="Descreva as principais características do imóvel..."
                rows={5}
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.descricao?.[0]}
            />
          </div>

          <div>
            <FormField
              label="Observações"
              htmlFor="observacoes"
            >
              <TextArea
                id="observacoes"
                name="observacoes"
                value={formData.observacoes}
                onChange={(valor) =>
                  atualizarCampo("observacoes", valor)
                }
                placeholder="Informações adicionais..."
                rows={4}
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.observacoes?.[0]}
            />
          </div>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href={
            modo === "editar" && initialData?.id
              ? `/imoveis/${initialData.id}`
              : "/imoveis"
          }
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Cancelar
        </Link>

        <button
          type="submit"
          disabled={pendente}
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