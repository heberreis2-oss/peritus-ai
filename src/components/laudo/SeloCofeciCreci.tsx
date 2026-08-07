export function SeloCofeciCreci() {
    return (
      <section className="evitar-quebra mt-12 rounded-xl border border-zinc-300 bg-zinc-50 p-6">
        <h2 className="text-center text-base font-bold uppercase tracking-[0.18em] text-zinc-800">
          Autenticação do Laudo
        </h2>
  
        <p className="mt-4 text-center text-sm leading-6 text-zinc-600">
          Este Parecer Técnico de Avaliação Mercadológica poderá
          receber o <strong>Selo Digital Certificador</strong> emitido
          pelo Sistema COFECI-CRECI, conforme regulamentação vigente.
        </p>
  
        <div className="mt-8 flex justify-center">
          <div className="flex h-52 w-52 flex-col items-center justify-center rounded-lg border-2 border-dashed border-zinc-400 bg-white">
            <p className="text-center text-sm font-bold uppercase tracking-wide text-zinc-500">
              SELO DIGITAL
            </p>
  
            <p className="mt-2 text-center text-sm font-semibold text-zinc-600">
              COFECI-CRECI
            </p>
  
            <p className="mt-5 px-6 text-center text-xs leading-5 text-zinc-400">
              Espaço reservado para afixação do
              Selo Digital Certificador.
            </p>
          </div>
        </div>
  
        <p className="mt-6 text-center text-xs text-zinc-500">
          O selo deverá ser emitido pelo Sistema COFECI-CRECI e
          afixado neste espaço quando aplicável.
        </p>
      </section>
    );
  }