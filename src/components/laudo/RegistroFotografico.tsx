type FotoRegistro = {
  id: string;
  arquivo: string;
  legenda: string | null;
  ambiente: string | null;
  origemImagem?: string | null;
};

type RegistroFotograficoProps = {
  fotos: FotoRegistro[];
};

export function RegistroFotografico({
  fotos,
}: RegistroFotograficoProps) {
  if (fotos.length === 0) {
    return (
      <p className="text-sm text-zinc-600">
        Nenhum registro fotográfico foi cadastrado para a vistoria.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-4">
      {fotos.map((foto, indice) => {
        const numero = String(indice + 1).padStart(2, "0");

        return (
          <figure
            key={foto.id}
            className="overflow-hidden rounded-sm border border-zinc-300 bg-white"
            style={{
              breakInside: "avoid",
              pageBreakInside: "avoid",
            }}
          >
            <div className="flex h-[60mm] items-center justify-center overflow-hidden bg-zinc-100">
              <img
                src={foto.arquivo}
                alt={
                  foto.legenda ??
                  foto.ambiente ??
                  `Foto ${indice + 1} da vistoria`
                }
                className="h-full w-full object-cover"
              />
            </div>

            <figcaption className="border-t border-zinc-300 px-2.5 py-1.5 text-center text-[12px] leading-4 text-zinc-700">
              <p className="font-semibold text-zinc-900">
                Figura {numero}
                {foto.ambiente ? ` – ${foto.ambiente}` : ""}
              </p>

              {foto.legenda ? (
                <p className="mt-0.5 text-zinc-600">
                  {foto.legenda}
                </p>
              ) : null}

              <p className="mt-1 text-[9px] font-semibold uppercase tracking-wide text-zinc-500">
                {foto.origemImagem === "TRATADA_IA"
                  ? "Cópia tratada por IA - apenas apoio visual"
                  : foto.origemImagem === "TRATADA_CONVENCIONAL"
                    ? "Cópia com ajuste convencional"
                    : "Registro original - sem tratamento generativo declarado"}
              </p>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
