export type CompatibilidadeAmostraIa =
  | "Alta"
  | "Média"
  | "Baixa";

export type DadosAmostraEncontradaIa = {
  /*
   * Grau de compatibilidade estimado entre o imóvel
   * encontrado e o imóvel avaliando.
   *
   * A compatibilidade serve apenas como apoio ao
   * avaliador e não representa aprovação automática.
   */
  compatibilidade: CompatibilidadeAmostraIa;

  /*
   * Título ou identificação resumida do anúncio.
   */
  titulo: string;

  /*
   * Tipo do imóvel efetivamente encontrado na fonte.
   *
   * Nunca deve ser copiado automaticamente do imóvel
   * avaliando.
   *
   * Caso a fonte não permita identificar a tipologia
   * com segurança, o valor deverá permanecer null.
   */
  tipoImovel?: string | null;

  /*
   * Localização efetivamente encontrada na fonte.
   *
   * Nenhuma parte da localização deve ser completada
   * por suposição da IA.
   */
  endereco?: string | null;
  condominio?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  estado?: string | null;

  /*
   * Áreas devem permanecer separadas.
   *
   * A IA não deve converter uma área em outra nem
   * presumir que área privativa, construída ou de
   * terreno representam o mesmo conceito.
   */
  areaTerreno?: number | null;
  areaConstruida?: number | null;
  areaPrivativa?: number | null;

  /*
   * Características físicas encontradas na fonte.
   *
   * Quando a informação não estiver disponível,
   * o campo deverá permanecer null.
   */
  quartos?: number | null;
  suites?: number | null;
  banheiros?: number | null;
  vagas?: number | null;

  possuiPiscina?: boolean | null;

  /*
   * Valor anunciado pela fonte.
   *
   * Este é o preço de oferta encontrado no anúncio,
   * não o valor de mercado calculado pelo PERITUS.
   *
   * A IA não aplica fator de oferta automaticamente.
   */
  valorOferta?: number | null;

  /*
   * Informações da fonte.
   *
   * fonte:
   * nome do portal, imobiliária ou site.
   *
   * origem:
   * descrição do tipo de origem, quando disponível.
   *
   * url:
   * endereço da página original utilizada como
   * evidência da amostra.
   *
   * A URL é obrigatória para que o avaliador possa
   * conferir a informação encontrada.
   */
  fonte: string;
  origem?: string | null;
  url: string;

  /*
   * Data de publicação do anúncio, apenas quando
   * informada pela própria fonte.
   *
   * A data de coleta NÃO pertence ao provedor.
   * Ela será registrada pelo PERITUS.
   */
  dataPublicacao?: string | null;

  /*
   * Texto factual encontrado na fonte que possa ajudar
   * o avaliador a compreender o imóvel.
   *
   * Este campo NÃO representa justificativa técnica,
   * fator de homogeneização ou decisão do avaliador.
   */
  observacoesFonte?: string | null;
};

export type AmostraCandidataIa =
  DadosAmostraEncontradaIa & {
    /*
     * Identificador temporário gerado pelo PERITUS.
     *
     * Não é fornecido pela IA.
     */
    id: string;

    /*
     * Data em que o PERITUS recebeu e validou
     * o candidato encontrado.
     *
     * Não é fornecida pela IA.
     */
    dataColeta: string;
  };

export type ImovelReferenciaPesquisaIa = {
  /*
   * Dados do imóvel avaliando utilizados apenas como
   * referência para localizar possíveis comparáveis.
   *
   * Estes dados pertencem ao cadastro do PERITUS.
   * O provedor externo não deve completar informações
   * ausentes por suposição.
   */
  tipo?: string | null;

  /*
   * Endereço do imóvel avaliando.
   *
   * Os componentes permanecem separados para preservar
   * exatamente os dados cadastrados no PERITUS.
   */
  logradouro?: string | null;
  numero?: string | null;
  complemento?: string | null;
  cep?: string | null;

  bairro?: string | null;
  cidade?: string | null;
  estado?: string | null;

  /*
   * Áreas do imóvel avaliando.
   *
   * Permanecem separadas porque representam conceitos
   * diferentes e não devem ser convertidas entre si.
   */
  areaTerreno?: number | null;
  areaConstruida?: number | null;
  areaPrivativa?: number | null;

  /*
   * Características físicas utilizadas como referência
   * para localizar imóveis potencialmente comparáveis.
   */
  quartos?: number | null;
  suites?: number | null;
  banheiros?: number | null;
  vagas?: number | null;
};

export type TipoOfertaPesquisaIa =
  | "VENDA"
  | "LOCACAO";

export type ContextoPesquisaAmostrasIa = {
  /*
   * Finalidade efetivamente utilizada pela pesquisa.
   *
   * A finalidade da própria PesquisaMercado tem
   * prioridade. A finalidade da Avaliacao pode ser
   * utilizada como fallback quando necessário.
   */
  finalidade: string | null;

  /*
   * Natureza comercial dos anúncios que a PERITUS IA
   * deve procurar.
   *
   * VENDA = ofertas de venda.
   * LOCACAO = ofertas de locação.
   * null = não presumir o tipo de oferta.
   */
  tipoOferta: TipoOfertaPesquisaIa | null;

  /** URLs já apresentadas ou cadastradas nesta pesquisa. */
  urlsExcluidas?: string[];
};

export type ResultadoPesquisaAmostrasIa = {
  /*
   * Indica se o provedor conseguiu executar a pesquisa.
   *
   * sucesso=true não significa que candidatos
   * obrigatoriamente foram encontrados.
   */
  sucesso: boolean;

  /*
   * Mensagem informativa para a interface.
   */
  mensagem?: string;

  /*
   * Candidatos já preparados pelo PERITUS.
   *
   * Permanecem temporários até que o avaliador
   * escolha quais serão incorporados à pesquisa
   * de mercado.
   */
  candidatos: AmostraCandidataIa[];
};

export type ResultadoProvedorPesquisaAmostrasIa = {
  /*
   * Resultado bruto aceito de um provedor externo.
   *
   * O provedor não controla IDs internos nem
   * a data de coleta do PERITUS.
   */
  sucesso: boolean;

  mensagem?: string;

  candidatos: DadosAmostraEncontradaIa[];
};
