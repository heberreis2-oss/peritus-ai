"use client";

import {
  useMemo,
  useState,
} from "react";

type MapaLocalizacaoPdfProps = {
  latitude: number;
  longitude: number;
  endereco: string;
};

export function MapaLocalizacaoPdf({
  latitude,
  longitude,
  endereco,
}: MapaLocalizacaoPdfProps) {
  const [imagemCarregada, setImagemCarregada] =
    useState(false);

  const mapaUrl = useMemo(() => {
    const parametros =
      new URLSearchParams({
        latitude:
          latitude.toString(),
        longitude:
          longitude.toString(),
      });

    return (
      `/api/mapa-estatico?` +
      parametros.toString()
    );
  }, [latitude, longitude]);

  return (
    <div
      data-laudo-mapa={
        imagemCarregada
          ? "pronto"
          : "carregando"
      }
      className="mt-8 break-inside-avoid"
    >
      <div className="mb-4">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
          Localização geográfica
        </p>

        <p className="mt-2 text-sm leading-6 text-zinc-700">
          {endereco}
        </p>
      </div>

      <div className="overflow-hidden border border-zinc-300 bg-zinc-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={mapaUrl}
          alt={`Mapa de localização do imóvel em ${endereco}`}
          className="block h-[320px] w-full object-cover print:h-[320px]"
          onLoad={() => {
            setImagemCarregada(true);
          }}
          onError={() => {
            setImagemCarregada(true);
          }}
        />
      </div>

      <div className="grid grid-cols-2 border border-t-0 border-zinc-300 text-xs">
        <div className="border-r border-zinc-300 px-4 py-3">
          <span className="font-semibold text-zinc-600">
            Latitude:
          </span>{" "}
          {latitude.toFixed(7)}
        </div>

        <div className="px-4 py-3">
          <span className="font-semibold text-zinc-600">
            Longitude:
          </span>{" "}
          {longitude.toFixed(7)}
        </div>
      </div>

      <p className="mt-2 text-[10px] leading-4 text-zinc-500">
        Fonte cartográfica: OpenStreetMap.
        Posição conforme as coordenadas
        cadastradas no sistema.
      </p>
    </div>
  );
}