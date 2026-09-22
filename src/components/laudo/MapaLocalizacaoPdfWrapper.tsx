"use client";

import dynamic from "next/dynamic";

type MapaLocalizacaoPdfWrapperProps = {
  latitude: number;
  longitude: number;
  endereco: string;
};

const MapaLocalizacaoPdf = dynamic(
  () =>
    import(
      "@/components/laudo/MapaLocalizacaoPdf"
    ).then(
      (modulo) =>
        modulo.MapaLocalizacaoPdf,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        data-laudo-mapa="carregando"
        className="mt-8 flex h-[390px] items-center justify-center border border-zinc-300 bg-zinc-100 text-sm text-zinc-500 print:break-inside-avoid"
      >
        Carregando mapa de localização...
      </div>
    ),
  },
);

export function MapaLocalizacaoPdfWrapper({
  latitude,
  longitude,
  endereco,
}: MapaLocalizacaoPdfWrapperProps) {
  return (
    <MapaLocalizacaoPdf
      latitude={latitude}
      longitude={longitude}
      endereco={endereco}
    />
  );
}