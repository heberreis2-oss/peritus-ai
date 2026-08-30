export type CompatibilidadeAmostraIa =
  | "Alta"
  | "Média"
  | "Baixa";

export type AmostraCandidataIa = {
  id: string;
  compatibilidade: CompatibilidadeAmostraIa;
  titulo: string;

  bairro?: string;
  cidade?: string;
  estado?: string;

  areaTerreno?: number | null;
  areaConstruida?: number | null;
  areaPrivativa?: number | null;

  quartos?: number | null;
  suites?: number | null;
  banheiros?: number | null;
  vagas?: number | null;

  possuiPiscina?: boolean | null;

  valorOferta?: number | null;

  fonte: string;
  origem?: string;
  url: string;
  dataColeta?: string;

  observacoesFonte?: string;
};

export type ImovelReferenciaPesquisaIa = {
  tipo?: string | null;

  bairro?: string | null;
  cidade?: string | null;
  estado?: string | null;

  areaTerreno?: number | null;
  areaConstruida?: number | null;
  areaPrivativa?: number | null;

  quartos?: number | null;
  suites?: number | null;
  banheiros?: number | null;
  vagas?: number | null;
};

export type ResultadoPesquisaAmostrasIa = {
  sucesso: boolean;
  mensagem?: string;
  candidatos: AmostraCandidataIa[];
};
