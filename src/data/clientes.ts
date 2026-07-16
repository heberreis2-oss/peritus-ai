export type ClienteTipo = "Pessoa Física" | "Pessoa Jurídica";

export type Cliente = {
  id: string;
  nome: string;
  cpfCnpj: string;
  telefone: string;
  cidade: string;
  tipo: ClienteTipo;
};

export const clientesMock: Cliente[] = [
  {
    id: "1",
    nome: "Maria Silva",
    cpfCnpj: "123.456.789-00",
    telefone: "(11) 98765-4321",
    cidade: "São Paulo",
    tipo: "Pessoa Física",
  },
  {
    id: "2",
    nome: "João Pereira",
    cpfCnpj: "987.654.321-00",
    telefone: "(21) 99876-5432",
    cidade: "Rio de Janeiro",
    tipo: "Pessoa Física",
  },
  {
    id: "3",
    nome: "Tech Solutions Ltda",
    cpfCnpj: "12.345.678/0001-90",
    telefone: "(11) 3456-7890",
    cidade: "São Paulo",
    tipo: "Pessoa Jurídica",
  },
  {
    id: "4",
    nome: "Ana Costa",
    cpfCnpj: "456.789.123-00",
    telefone: "(31) 97654-3210",
    cidade: "Belo Horizonte",
    tipo: "Pessoa Física",
  },
  {
    id: "5",
    nome: "Logística Norte S/A",
    cpfCnpj: "98.765.432/0001-10",
    telefone: "(47) 3344-5566",
    cidade: "Joinville",
    tipo: "Pessoa Jurídica",
  },
  {
    id: "6",
    nome: "Carlos Mendes",
    cpfCnpj: "321.654.987-00",
    telefone: "(41) 98877-6655",
    cidade: "Curitiba",
    tipo: "Pessoa Física",
  },
  {
    id: "7",
    nome: "Construtora Horizonte Ltda",
    cpfCnpj: "45.678.901/0001-23",
    telefone: "(85) 3222-1100",
    cidade: "Fortaleza",
    tipo: "Pessoa Jurídica",
  },
  {
    id: "8",
    nome: "Fernanda Oliveira",
    cpfCnpj: "654.321.987-00",
    telefone: "(51) 99123-4567",
    cidade: "Porto Alegre",
    tipo: "Pessoa Física",
  },
];

export const estadosBrasil = [
  { value: "AC", label: "Acre" },
  { value: "AL", label: "Alagoas" },
  { value: "AP", label: "Amapá" },
  { value: "AM", label: "Amazonas" },
  { value: "BA", label: "Bahia" },
  { value: "CE", label: "Ceará" },
  { value: "DF", label: "Distrito Federal" },
  { value: "ES", label: "Espírito Santo" },
  { value: "GO", label: "Goiás" },
  { value: "MA", label: "Maranhão" },
  { value: "MT", label: "Mato Grosso" },
  { value: "MS", label: "Mato Grosso do Sul" },
  { value: "MG", label: "Minas Gerais" },
  { value: "PA", label: "Pará" },
  { value: "PB", label: "Paraíba" },
  { value: "PR", label: "Paraná" },
  { value: "PE", label: "Pernambuco" },
  { value: "PI", label: "Piauí" },
  { value: "RJ", label: "Rio de Janeiro" },
  { value: "RN", label: "Rio Grande do Norte" },
  { value: "RS", label: "Rio Grande do Sul" },
  { value: "RO", label: "Rondônia" },
  { value: "RR", label: "Roraima" },
  { value: "SC", label: "Santa Catarina" },
  { value: "SP", label: "São Paulo" },
  { value: "SE", label: "Sergipe" },
  { value: "TO", label: "Tocantins" },
];
