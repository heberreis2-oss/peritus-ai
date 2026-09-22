export type GrauClassificacao =
  | "Grau I"
  | "Grau II"
  | "Grau III";

export type GrauOuNaoClassificado =
  | GrauClassificacao
  | "Não classificado";

export type ResultadoCriterioFundamentacao = {
  codigo: string;
  nome: string;
  grau: GrauClassificacao | null;
  pontos: 0 | 1 | 2 | 3;
  atendido: boolean;
  justificativa: string;
};

export type ResultadoFundamentacao = {
  classificavel: boolean;
  grau: GrauClassificacao | null;
  pontuacaoTotal: number;
  criterios: ResultadoCriterioFundamentacao[];
  observacoes: string[];
};

export type ResultadoPrecisao = {
  classificavel: boolean;
  grau: GrauClassificacao | null;

  nivelConfiancaPercentual: number;

  limiteInferior: number | null;
  limiteSuperior: number | null;

  amplitudeAbsoluta: number | null;
  amplitudePercentual: number | null;

  justificativa: string;
};

export type FatorHomogeneizacaoClassificacao = {
  codigo: string;
  valor: number | null | undefined;
  observacoes?: string | null;
};

export type AmostraClassificacao = {
  id: string;

  fonte?: string | null;
  dataColeta?: Date | string | null;

  endereco?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  estado?: string | null;

  tipoImovel?: string | null;

  quartos?: number | null;
  suites?: number | null;
  banheiros?: number | null;
  vagas?: number | null;

  area?: number | null;

  valorOferta?: number | null;
  valorMetroQuadrado?: number | null;

  fatorOferta?: number | null;

  valorHomogeneizado?: number | null;

  link?: string | null;
  telefoneContato?: string | null;

  observacoes?: string | null;

  fatoresHomogeneizacao?:
    FatorHomogeneizacaoClassificacao[];
};

export type EntradaFundamentacaoFatores = {
  amostras: AmostraClassificacao[];

  /*
   * Caracterização do imóvel avaliando.
   */
  caracterizacaoCompletaTodosFatores: boolean;

  caracterizacaoCompletaFatoresUtilizados: boolean;

  /*
   * Fotografias das amostras de mercado.
   *
   * Enquanto o PERITUS não possuir vínculo
   * estruturado de fotografias com as amostras,
   * este campo não deve ser presumido como true.
   */
  possuiFotosTodasAmostras?: boolean;

  /*
   * Requisitos adicionais para eventual
   * enquadramento em Grau III.
   *
   * Eles devem ser comprovados pelo sistema,
   * nunca presumidos.
   */
  laudoCompleto?: boolean;

  enderecosFontesCompletos?: boolean;

  valorAdotadoCoincideEstimativaCentral?: boolean;
};

export type EntradaPrecisao = {
  valores: number[];

  nivelConfiancaPercentual?: number;
};