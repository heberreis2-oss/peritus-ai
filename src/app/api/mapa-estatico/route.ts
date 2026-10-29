import { obterUsuarioSessao } from "@/lib/auth";
import sharp, {
    type OverlayOptions,
  } from "sharp";
  
  import type { NextRequest } from "next/server";
  
  export const runtime = "nodejs";
  export const dynamic = "force-dynamic";
  
  const TILE_SIZE = 256;
  const MAP_WIDTH = 900;
  const MAP_HEIGHT = 360;
  const ZOOM = 17;
  
  function converterLongitudeParaTileX(
    longitude: number,
    zoom: number,
  ) {
    return (
      ((longitude + 180) / 360) *
      2 ** zoom
    );
  }
  
  function converterLatitudeParaTileY(
    latitude: number,
    zoom: number,
  ) {
    const latitudeRad =
      (latitude * Math.PI) / 180;
  
    return (
      ((1 -
        Math.asinh(
          Math.tan(latitudeRad),
        ) /
          Math.PI) /
        2) *
      2 ** zoom
    );
  }
  
  function normalizarTileX(
    x: number,
    zoom: number,
  ) {
    const quantidadeTiles =
      2 ** zoom;
  
    return (
      ((x % quantidadeTiles) +
        quantidadeTiles) %
      quantidadeTiles
    );
  }
  
  function limitarTileY(
    y: number,
    zoom: number,
  ) {
    const maximo =
      2 ** zoom - 1;
  
    return Math.max(
      0,
      Math.min(maximo, y),
    );
  }
  
  async function baixarTile(
    x: number,
    y: number,
    zoom: number,
  ): Promise<Buffer> {
    const tileX =
      normalizarTileX(x, zoom);
  
    const tileY =
      limitarTileY(y, zoom);
  
    const url =
      `https://tile.openstreetmap.org/` +
      `${zoom}/${tileX}/${tileY}.png`;
  
    const resposta = await fetch(
      url,
      {
        headers: {
          "User-Agent":
            "PeritusAI/1.0 mapa de laudo imobiliario",
          Accept: "image/png",
        },
        cache: "no-store",
      },
    );
  
    if (!resposta.ok) {
      throw new Error(
        `Falha ao carregar o tile ${zoom}/${tileX}/${tileY}.`,
      );
    }
  
    return Buffer.from(
      await resposta.arrayBuffer(),
    );
  }
  
  function criarMarcadorSvg() {
    return Buffer.from(`
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="54"
        height="66"
        viewBox="0 0 54 66"
      >
        <defs>
          <filter
            id="sombra"
            x="-40%"
            y="-30%"
            width="180%"
            height="190%"
          >
            <feDropShadow
              dx="0"
              dy="4"
              stdDeviation="4"
              flood-color="#0f172a"
              flood-opacity="0.38"
            />
          </filter>
        </defs>
  
        <path
          d="
            M27 2
            C13.2 2 2 13.2 2 27
            C2 44.6 27 64 27 64
            C27 64 52 44.6 52 27
            C52 13.2 40.8 2 27 2
            Z
          "
          fill="#047857"
          stroke="#ffffff"
          stroke-width="4"
          filter="url(#sombra)"
        />
  
        <circle
          cx="27"
          cy="27"
          r="9"
          fill="#ffffff"
        />
      </svg>
    `);
  }
  
  function criarAtribuicaoSvg() {
    return Buffer.from(`
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="310"
        height="26"
      >
        <rect
          width="310"
          height="26"
          rx="3"
          fill="white"
          fill-opacity="0.88"
        />
  
        <text
          x="10"
          y="18"
          font-family="Arial, Helvetica, sans-serif"
          font-size="12"
          fill="#3f3f46"
        >
          © OpenStreetMap contributors
        </text>
      </svg>
    `);
  }
  
  export async function GET(
    request: NextRequest,
  ) {
  if (!(await obterUsuarioSessao())) {
    return Response.json({ sucesso: false, mensagem: "Usuário não autenticado." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

    try {
      const latitude =
        Number(
          request.nextUrl.searchParams.get(
            "latitude",
          ),
        );
  
      const longitude =
        Number(
          request.nextUrl.searchParams.get(
            "longitude",
          ),
        );
  
      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude)
      ) {
        return Response.json(
          {
            error:
              "Latitude ou longitude inválida.",
          },
          {
            status: 400,
          },
        );
      }
  
      const tileXExato =
        converterLongitudeParaTileX(
          longitude,
          ZOOM,
        );
  
      const tileYExato =
        converterLatitudeParaTileY(
          latitude,
          ZOOM,
        );
  
      const centroPixelX =
        tileXExato * TILE_SIZE;
  
      const centroPixelY =
        tileYExato * TILE_SIZE;
  
      const inicioPixelX =
        centroPixelX -
        MAP_WIDTH / 2;
  
      const inicioPixelY =
        centroPixelY -
        MAP_HEIGHT / 2;
  
      const primeiroTileX =
        Math.floor(
          inicioPixelX /
            TILE_SIZE,
        );
  
      const primeiroTileY =
        Math.floor(
          inicioPixelY /
            TILE_SIZE,
        );
  
      const ultimoTileX =
        Math.floor(
          (inicioPixelX +
            MAP_WIDTH) /
            TILE_SIZE,
        );
  
      const ultimoTileY =
        Math.floor(
          (inicioPixelY +
            MAP_HEIGHT) /
            TILE_SIZE,
        );
  
      const larguraMosaico =
        (ultimoTileX -
          primeiroTileX +
          1) *
        TILE_SIZE;
  
      const alturaMosaico =
        (ultimoTileY -
          primeiroTileY +
          1) *
        TILE_SIZE;
  
      const composicoes:
        OverlayOptions[] = [];
  
      for (
        let tileY = primeiroTileY;
        tileY <= ultimoTileY;
        tileY += 1
      ) {
        for (
          let tileX = primeiroTileX;
          tileX <= ultimoTileX;
          tileX += 1
        ) {
          const tile =
            await baixarTile(
              tileX,
              tileY,
              ZOOM,
            );
  
          composicoes.push({
            input: tile,
            left:
              (tileX -
                primeiroTileX) *
              TILE_SIZE,
            top:
              (tileY -
                primeiroTileY) *
              TILE_SIZE,
          });
        }
      }
  
      const mosaico =
        await sharp({
          create: {
            width:
              larguraMosaico,
            height:
              alturaMosaico,
            channels: 4,
            background: {
              r: 229,
              g: 231,
              b: 235,
              alpha: 1,
            },
          },
        })
          .composite(
            composicoes,
          )
          .png()
          .toBuffer();
  
      const deslocamentoX =
        Math.round(
          inicioPixelX -
            primeiroTileX *
              TILE_SIZE,
        );
  
      const deslocamentoY =
        Math.round(
          inicioPixelY -
            primeiroTileY *
              TILE_SIZE,
        );
  
      const mapaRecortado =
        await sharp(mosaico)
          .extract({
            left:
              deslocamentoX,
            top:
              deslocamentoY,
            width:
              MAP_WIDTH,
            height:
              MAP_HEIGHT,
          })
          .png()
          .toBuffer();
  
      const marcador =
        criarMarcadorSvg();
  
      const atribuicao =
        criarAtribuicaoSvg();
  
      const mapaFinal =
        await sharp(
          mapaRecortado,
        )
          .composite([
            {
              input:
                marcador,
              left:
                Math.round(
                  MAP_WIDTH / 2 -
                    27,
                ),
              top:
                Math.round(
                  MAP_HEIGHT / 2 -
                    64,
                ),
            },
            {
              input:
                atribuicao,
              left:
                MAP_WIDTH -
                320,
              top:
                MAP_HEIGHT -
                34,
            },
          ])
          .png()
          .toBuffer();
  
      return new Response(
        new Uint8Array(
          mapaFinal,
        ),
        {
          status: 200,
          headers: {
            "Content-Type":
              "image/png",
            "Cache-Control":
              "private, no-store",
          },
        },
      );
    } catch (error) {
      console.error(
        "Erro ao gerar mapa estático:",
        error,
      );
  
      return Response.json(
        {
          error:
            "Não foi possível gerar o mapa estático.",
        },
        {
          status: 500,
        },
      );
    }
  }