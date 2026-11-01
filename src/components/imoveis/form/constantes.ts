import type { ImovelFormData } from "./tipos";

export const formularioInicial: ImovelFormData = {
  clienteId: "",
  titulo: "",
  tipo: "",
  finalidade: "",

  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "",

  latitude: "",
  longitude: "",

  areaTerreno: "",
  areaConstruida: "",
  areaPrivativa: "",

  quartos: "",
  suites: "",
  banheiros: "",
  vagas: "",
  anoConstrucao: "",

  padraoConstrutivo: "",
  conservacao: "",
  matricula: "",
  cnm: "",
  cartorioRegistro: "",
  titularDocumental: "",
  cadastroMunicipal: "",
  zonaFiscal: "",
  quadra: "",
  lote: "",
  loteamento: "",
  testada: "",
  fundos: "",
  lateralDireita: "",
  lateralEsquerda: "",
  areaConstrucaoPrincipal: "",
  areaConstrucaoComplementar: "",
  areaAverbada: "",
  numeroAverbacao: "",
  dataAverbacao: "",
  conciliacaoDocumental: "",
  gravamesInformados: "",
  descricao: "",
  observacoes: "",
};

export const finalidadesImovel = [
  { value: "COMPRA_VENDA", label: "Compra e venda" },
  { value: "LOCACAO", label: "Locação" },
  { value: "FINANCIAMENTO", label: "Financiamento" },
  { value: "GARANTIA", label: "Garantia" },
  { value: "JUDICIAL", label: "Judicial" },
  { value: "INVENTARIO", label: "Inventário" },
  { value: "DESAPROPRIACAO", label: "Desapropriação" },
  { value: "OUTRA", label: "Outra" },
];

export const padroesConstrutivos = [
  { value: "POPULAR", label: "Popular" },
  { value: "BAIXO", label: "Baixo" },
  { value: "NORMAL", label: "Normal" },
  { value: "ALTO", label: "Alto" },
  { value: "LUXO", label: "Luxo" },
];

export const estadosConservacao = [
  { value: "NOVO", label: "Novo" },
  { value: "MUITO_BOM", label: "Muito bom" },
  { value: "BOM", label: "Bom" },
  { value: "REGULAR", label: "Regular" },
  { value: "RUIM", label: "Ruim" },
  {
    value: "NECESSITA_REFORMA",
    label: "Necessita de reforma",
  },
];
