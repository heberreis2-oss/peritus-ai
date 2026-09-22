import { useEffect, useRef } from "react";
import type {
  LeafletMouseEvent,
  Map as LeafletMap,
  Marker as LeafletMarker,
} from "leaflet";

type MapaLocalizacaoProps = {
  latitude: number;
  longitude: number;
  onLocalizacaoChange: (
    latitude: number,
    longitude: number,
  ) => void;
  altura?: number;
  zoom?: number;
};

const LEAFLET_CSS_ID = "peritus-leaflet-css";
const LEAFLET_CSS_URL =
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";

function garantirCssLeaflet() {
  if (
    typeof document === "undefined" ||
    document.getElementById(LEAFLET_CSS_ID)
  ) {
    return;
  }

  const link = document.createElement("link");
  link.id = LEAFLET_CSS_ID;
  link.rel = "stylesheet";
  link.href = LEAFLET_CSS_URL;
  link.crossOrigin = "";

  document.head.appendChild(link);
}

function limitarLatitude(latitude: number) {
  return Math.min(90, Math.max(-90, latitude));
}

function normalizarLongitude(longitude: number) {
  if (longitude > 180) {
    return 180;
  }

  if (longitude < -180) {
    return -180;
  }

  return longitude;
}

export default function MapaLocalizacao({
  latitude,
  longitude,
  onLocalizacaoChange,
  altura = 420,
  zoom = 17,
}: MapaLocalizacaoProps) {
  const elementoMapaRef = useRef<HTMLDivElement | null>(null);
  const mapaRef = useRef<LeafletMap | null>(null);
  const marcadorRef = useRef<LeafletMarker | null>(null);
  const callbackRef = useRef(onLocalizacaoChange);

  useEffect(() => {
    callbackRef.current = onLocalizacaoChange;
  }, [onLocalizacaoChange]);

  useEffect(() => {
    garantirCssLeaflet();

    let cancelado = false;

    async function iniciarMapa() {
      if (
        !elementoMapaRef.current ||
        mapaRef.current
      ) {
        return;
      }

      const L = await import("leaflet");

      if (
        cancelado ||
        !elementoMapaRef.current
      ) {
        return;
      }

      const posicaoInicial: [number, number] = [
        limitarLatitude(latitude),
        normalizarLongitude(longitude),
      ];

      const mapa = L.map(elementoMapaRef.current, {
        center: posicaoInicial,
        zoom,
        zoomControl: true,
        attributionControl: true,
      });

      L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
        },
      ).addTo(mapa);

      const iconeMarcador = L.divIcon({
        className: "",
        html: `
          <div
            aria-hidden="true"
            style="
              display:flex;
              align-items:center;
              justify-content:center;
              width:38px;
              height:38px;
              border:3px solid white;
              border-radius:9999px 9999px 9999px 4px;
              background:#047857;
              box-shadow:0 4px 12px rgba(15,23,42,.35);
              color:white;
              font-size:20px;
              transform:rotate(-45deg);
            "
          >
            <span style="transform:rotate(45deg)">●</span>
          </div>
        `,
        iconSize: [38, 38],
        iconAnchor: [19, 38],
      });

      const marcador = L.marker(posicaoInicial, {
        draggable: true,
        icon: iconeMarcador,
        autoPan: true,
        title: "Localização do imóvel",
      }).addTo(mapa);

      function atualizarLocalizacao(
        novaLatitude: number,
        novaLongitude: number,
      ) {
        callbackRef.current(
          Number(novaLatitude.toFixed(7)),
          Number(novaLongitude.toFixed(7)),
        );
      }

      mapa.on(
        "click",
        (evento: LeafletMouseEvent) => {
          marcador.setLatLng(evento.latlng);
          atualizarLocalizacao(
            evento.latlng.lat,
            evento.latlng.lng,
          );
        },
      );

      marcador.on("dragend", () => {
        const posicao = marcador.getLatLng();

        atualizarLocalizacao(
          posicao.lat,
          posicao.lng,
        );
      });

      mapaRef.current = mapa;
      marcadorRef.current = marcador;

      window.setTimeout(() => {
        mapa.invalidateSize();
      }, 100);
    }

    void iniciarMapa();

    return () => {
      cancelado = true;

      if (mapaRef.current) {
        mapaRef.current.remove();
        mapaRef.current = null;
        marcadorRef.current = null;
      }
    };
  }, [zoom]);

  useEffect(() => {
    const mapa = mapaRef.current;
    const marcador = marcadorRef.current;

    if (!mapa || !marcador) {
      return;
    }

    const novaPosicao: [number, number] = [
      limitarLatitude(latitude),
      normalizarLongitude(longitude),
    ];

    marcador.setLatLng(novaPosicao);
    mapa.setView(novaPosicao, mapa.getZoom(), {
      animate: true,
    });
  }, [latitude, longitude]);

  return (
    <div className="space-y-3">
      <div
        ref={elementoMapaRef}
        className="w-full overflow-hidden rounded-xl border border-slate-300 bg-slate-100 shadow-inner"
        style={{ height: `${altura}px` }}
        aria-label="Mapa interativo da localização do imóvel"
      />

      <p className="text-xs leading-5 text-slate-500">
        Clique no mapa ou arraste o marcador para ajustar
        a posição exata do imóvel.
      </p>
    </div>
  );
}