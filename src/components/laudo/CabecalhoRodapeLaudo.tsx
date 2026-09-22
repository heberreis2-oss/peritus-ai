type CabecalhoRodapeLaudoProps = {
    tituloDocumento?: string;
    codigoAvaliacao: string;
    responsavelTecnico?: string | null;
    cnai?: string | null;
  };
  
  export function CabecalhoRodapeLaudo({
    tituloDocumento = "Parecer Técnico de Avaliação Mercadológica",
    codigoAvaliacao,
    responsavelTecnico,
    cnai,
  }: CabecalhoRodapeLaudoProps) {
    return (
      <>
        <header className="laudo-cabecalho hidden print:flex">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-900">
              PERITUS
            </p>
            <p className="mt-0.5 text-[9px] text-zinc-600">
              {tituloDocumento}
            </p>
          </div>
  
          <div className="text-right text-[9px] text-zinc-600">
            <p className="font-semibold text-zinc-900">
              {codigoAvaliacao}
            </p>
            <p>
              Página <span className="pagina-atual" /> de{" "}
              <span className="total-paginas" />
            </p>
          </div>
        </header>
  
        <footer className="laudo-rodape hidden print:flex">
          <div>
            <p className="font-medium text-zinc-700">
              {responsavelTecnico || "Responsável técnico"}
            </p>
            <p>
              Perito Avaliador
              {cnai ? ` • CNAI ${cnai}` : ""}
            </p>
          </div>
  
          <p className="font-medium text-zinc-700">
            {codigoAvaliacao}
          </p>
        </footer>
  
        <style>{`
          @media print {
            @page {
              size: A4;
              margin: 20mm 15mm 18mm 15mm;
            }
  
            .laudo-cabecalho {
              position: fixed;
              top: -14mm;
              left: 0;
              right: 0;
              height: 10mm;
              align-items: flex-end;
              justify-content: space-between;
              border-bottom: 1px solid #d4d4d8;
              padding-bottom: 2mm;
            }
  
            .laudo-rodape {
              position: fixed;
              bottom: -13mm;
              left: 0;
              right: 0;
              height: 9mm;
              align-items: flex-start;
              justify-content: space-between;
              border-top: 1px solid #d4d4d8;
              padding-top: 2mm;
              font-size: 8px;
              color: #71717a;
            }
  
            .pagina-atual::after {
              content: counter(page);
            }
  
            .total-paginas::after {
              content: counter(pages);
            }
  
            .evitar-quebra {
              break-inside: avoid;
              page-break-inside: avoid;
            }
  
            .quebra-antes {
              break-before: page;
              page-break-before: always;
            }
  
            h1,
            h2,
            h3 {
              break-after: avoid;
              page-break-after: avoid;
            }
  
            table,
            figure,
            img {
              break-inside: avoid;
              page-break-inside: avoid;
            }
          }
        `}</style>
      </>
    );
  }