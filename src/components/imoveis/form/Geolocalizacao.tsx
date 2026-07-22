"use client";

import FormField from "@/components/ui/FormField";
import TextInput from "@/components/ui/TextInput";
import dynamic from "next/dynamic";
import MensagemErro from "./MensagemErro";
import type {
  AtualizarCampo,
  ErrosFormulario,
  ImovelFormData,
  StatusMensagem,
} from "./tipos";

const MapaLocalizacao = dynamic(
  () => import("./MapaLocalizacao"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[420px] items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-600">
        Carregando mapa...
      </div>
    ),
  },
);

type GeolocalizacaoProps = {
  formData: ImovelFormData;
  erros?: ErrosFormulario;
  atualizarCampo: AtualizarCampo;
  obterLocalizacaoAtual: () => void;
  capturandoLocalizacao: boolean;
  precisaoLocalizacao: number | null;
  statusLocalizacao: StatusMensagem;
  coordenadasValidas: boolean;
  googleMapsUrl: string;
};

export default function Geolocalizacao({
  formData,
  erros,
  atualizarCampo,
  obterLocalizacaoAtual,
  capturandoLocalizacao,
  precisaoLocalizacao,
  statusLocalizacao,
  coordenadasValidas,
  googleMapsUrl,
}: GeolocalizacaoProps) {
  const latitude = Number(
    formData.latitude.replace(",", "."),
  );

  const longitude = Number(
    formData.longitude.replace(",", "."),
  );

  function atualizarCoordenadas(
    novaLatitude: number,
    novaLongitude: number,
  ) {
    atualizarCampo(
      "latitude",
      novaLatitude.toFixed(7),
    );

    atualizarCampo(
      "longitude",
      novaLongitude.toFixed(7),
    );
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-slate-900">
          Localização geográfica
        </h3>

        <p className="mt-1 text-sm text-slate-600">
          A localização representa o imóvel cadastrado. Ela pode ser
          definida pelo endereço, pelo GPS do dispositivo ou ajustada
          diretamente no mapa.
        </p>
      </div>

      <div className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FormField label="Latitude" htmlFor="latitude">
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
              mensagem={erros?.latitude?.[0]}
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
              mensagem={erros?.longitude?.[0]}
            />
          </div>
        </div>

        {(formData.latitude ||
          formData.longitude) &&
          !coordenadasValidas && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Informe uma latitude entre -90 e 90 e uma
              longitude entre -180 e 180.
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

        {coordenadasValidas ? (
          <div className="space-y-3">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                Posição do imóvel
              </h4>

              <p className="mt-1 text-sm text-slate-600">
                Clique no mapa ou arraste o marcador para
                corrigir a posição exata.
              </p>
            </div>

            <MapaLocalizacao
              latitude={latitude}
              longitude={longitude}
              onChange={atualizarCoordenadas}
            />
          </div>
        ) : (
          <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
            <div>
              <p className="font-medium text-slate-700">
                O mapa aparecerá quando houver coordenadas
                válidas.
              </p>

              <p className="mt-2 text-sm text-slate-500">
                Use o GPS, informe latitude e longitude ou
                aguarde a localização automática pelo
                endereço.
              </p>
            </div>
          </div>
        )}

        <p className="text-xs leading-5 text-slate-500">
          A captura por GPS depende da permissão do navegador e
          normalmente exige acesso por HTTPS ou localhost. O
          marcador sempre representa a localização do imóvel.
        </p>
      </div>
    </section>
  );
}