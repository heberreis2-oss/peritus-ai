type CaracterizacaoRegiaoLaudoProps = {
    bairro?: string | null;
    cidade?: string | null;
    estado?: string | null;
  };
  
  export function CaracterizacaoRegiaoLaudo({
    bairro,
    cidade,
    estado,
  }: CaracterizacaoRegiaoLaudoProps) {
    const localizacao = [bairro, cidade, estado].filter(Boolean).join(", ");
  
    return (
      <div className="evitar-quebra mt-8 border border-zinc-300 bg-zinc-50 px-5 py-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-500">
          Caracterização da região
        </p>
  
        <p className="mt-3 text-justify leading-7 text-zinc-800">
          O imóvel encontra-se inserido
          {localizacao ? ` na região de ${localizacao}` : " em região urbana"},
          em área com ocupação consolidada ou em desenvolvimento, servida por
          infraestrutura e equipamentos urbanos compatíveis com sua localização.
          Foram consideradas a inserção urbana, a acessibilidade, o padrão de
          ocupação predominante e a influência da localização na formação do
          valor imobiliário.
        </p>
  
        <p className="mt-3 text-justify leading-7 text-zinc-800">
          Esta caracterização é sintética e utiliza os elementos cadastrados no
          sistema. Informações verificadas em vistoria, documentos ou diligências
          complementares prevalecem quando registradas pelo avaliador.
        </p>
      </div>
    );
  }