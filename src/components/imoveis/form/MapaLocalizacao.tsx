"use client";

import L from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { useEffect, useMemo } from "react";
import "leaflet/dist/leaflet.css";

type MapaLocalizacaoProps = {
  latitude: number;
  longitude: number;
  onLocationChangeAction: (
    latitude: number,
    longitude: number,
  ) => void;
};

type ControladorMapaProps = {
  latitude: number;
  longitude: number;
};

type EventosMapaProps = {
  onLocationChangeAction:
    MapaLocalizacaoProps["onLocationChangeAction"];
};

function ControladorMapa({
  latitude,
  longitude,
}: ControladorMapaProps) {
  const mapa = useMap();

  useEffect(() => {
    mapa.setView(
      [latitude, longitude],
      mapa.getZoom(),
      {
        animate: true,
      },
    );
  }, [latitude, longitude, mapa]);

  return null;
}

function EventosMapa({
  onLocationChangeAction,
}: EventosMapaProps) {
  useMapEvents({
    click(evento) {
      onLocationChangeAction(
        evento.latlng.lat,
        evento.latlng.lng,
      );
    },
  });

  return null;
}

export default function MapaLocalizacao({
  latitude,
  longitude,
  onLocationChangeAction,
}: MapaLocalizacaoProps) {
  const posicao = useMemo<
    [number, number]
  >(
    () => [latitude, longitude],
    [latitude, longitude],
  );

  const iconeMarcador = useMemo(
    () =>
      L.divIcon({
        className: "",
        html: `
          <div
            style="
              display:flex;
              align-items:center;
              justify-content:center;
              width:34px;
              height:34px;
              border:3px solid white;
              border-radius:9999px 9999px 9999px 4px;
              background:#047857;
              box-shadow:0 3px 10px rgba(15,23,42,.35);
              transform:rotate(-45deg);
            "
          >
            <div
              style="
                width:10px;
                height:10px;
                border-radius:9999px;
                background:white;
              "
            ></div>
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 34],
      }),
    [],
  );

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300">
      <MapContainer
        center={posicao}
        zoom={18}
        scrollWheelZoom
        className="h-[420px] w-full"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <ControladorMapa
          latitude={latitude}
          longitude={longitude}
        />

        <EventosMapa
          onLocationChangeAction={
            onLocationChangeAction
          }
        />

        <Marker
          draggable
          icon={iconeMarcador}
          position={posicao}
          eventHandlers={{
            dragend(evento) {
              const marcador =
                evento.target as L.Marker;

              const novaPosicao =
                marcador.getLatLng();

              onLocationChangeAction(
                novaPosicao.lat,
                novaPosicao.lng,
              );
            },
          }}
        />
      </MapContainer>
    </div>
  );
}