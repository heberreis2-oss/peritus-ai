type MemorialDescritivoLaudoProps = {
  titulo?: string | null;
  tipo?: string | null;
  endereco: string;
  areaTerreno?: number | null;
  areaConstruida?: number | null;
  areaPrivativa?: number | null;
  areaAdotada?: number | null;
  justificativaAreaAdotada?: string | null;
};

function formatarArea(
  valor: number | null | undefined,
) {
  if (!valor || valor <= 0) {
    return null;
  }

  return `${valor.toLocaleString(
    "pt-BR",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  )} m²`;
}

function formatarTipo(
  tipo: string | null | undefined,
) {
  if (!tipo) {
    return "imóvel";
  }

  return tipo
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(
      /\b\w/g,
      (letra) =>
        letra.toUpperCase(),
    );
}

function areasDiferentes(
  areaCadastrada:
    | number
    | null
    | undefined,
  areaAdotada:
    | number
    | null
    | undefined,
) {
  if (
    !areaCadastrada ||
    areaCadastrada <= 0 ||
    !areaAdotada ||
    areaAdotada <= 0
  ) {
    return false;
  }

  return (
    Math.abs(
      areaCadastrada -
        areaAdotada,
    ) > 0.0001
  );
}

export function MemorialDescritivoLaudo({
  titulo,
  tipo,
  endereco,
  areaTerreno,
  areaConstruida,
  areaPrivativa,
  areaAdotada,
  justificativaAreaAdotada,
}: MemorialDescritivoLaudoProps) {
  const areas = [
    areaTerreno
      ? `área de terreno de ${formatarArea(
          areaTerreno,
        )}`
      : null,

    areaConstruida
      ? `área construída cadastrada de ${formatarArea(
          areaConstruida,
        )}`
      : null,

    areaPrivativa
      ? `área privativa de ${formatarArea(
          areaPrivativa,
        )}`
      : null,
  ].filter(Boolean);

  const existeDivergenciaArea =
    areasDiferentes(
      areaConstruida,
      areaAdotada,
    );

  const possuiJustificativa =
    Boolean(
      justificativaAreaAdotada?.trim(),
    );

  return (
    <div className="evitar-quebra mt-8 border-l-4 border-zinc-900 bg-zinc-50 px-5 py-4">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-500">
        Memorial descritivo sintético
      </p>

      <p className="mt-3 text-justify leading-7 text-zinc-800">
        O imóvel avaliando consiste em{" "}
        <strong>
          {formatarTipo(tipo)}
        </strong>
        {titulo
          ? `, identificado como ${titulo}`
          : ""}
        , situado em{" "}
        <strong>{endereco}</strong>
        {areas.length > 0
          ? `, apresentando ${areas.join(
              ", ",
            )}`
          : ""}
        .

        {existeDivergenciaArea ? (
          <>
            {" "}
            Para fins do cálculo pelo método
            adotado, foi considerada área
            construída de{" "}
            <strong>
              {formatarArea(
                areaAdotada,
              )}
            </strong>
            , distinta da área construída
            cadastrada de{" "}
            <strong>
              {formatarArea(
                areaConstruida,
              )}
            </strong>
            {possuiJustificativa
              ? ", conforme justificativa técnica registrada nesta avaliação"
              : ""}
            .
          </>
        ) : null}

        {" "}
        A análise considera as
        características físicas registradas,
        a localização, a tipologia do bem e
        os elementos técnicos disponíveis na
        data de referência.
      </p>
    </div>
  );
}