export const tiposImovel = [
  {
    value: "APARTAMENTO",
    label: "Apartamento",
  },
  {
    value: "CASA",
    label: "Casa",
  },
  {
    value: "SOBRADO",
    label: "Sobrado",
  },
  {
    value: "TERRENO",
    label: "Terreno",
  },
  {
    value: "SALA_COMERCIAL",
    label: "Sala comercial",
  },
  {
    value: "LOJA",
    label: "Loja",
  },
  {
    value: "GALPAO",
    label: "Galpão",
  },
  {
    value: "PREDIO",
    label: "Prédio",
  },
  {
    value: "RURAL",
    label: "Imóvel rural",
  },
  {
    value: "OUTRO",
    label: "Outro",
  },
] as const;

export const statusImovel = [
  {
    value: "ATIVO",
    label: "Ativo",
  },
  {
    value: "INATIVO",
    label: "Inativo",
  },
] as const;

export const estadosBrasil = [
  { value: "AC", label: "Acre" },
  { value: "AL", label: "Alagoas" },
  { value: "AP", label: "Amapá" },
  { value: "AM", label: "Amazonas" },
  { value: "BA", label: "Bahia" },
  { value: "CE", label: "Ceará" },
  {
    value: "DF",
    label: "Distrito Federal",
  },
  {
    value: "ES",
    label: "Espírito Santo",
  },
  { value: "GO", label: "Goiás" },
  { value: "MA", label: "Maranhão" },
  {
    value: "MT",
    label: "Mato Grosso",
  },
  {
    value: "MS",
    label: "Mato Grosso do Sul",
  },
  {
    value: "MG",
    label: "Minas Gerais",
  },
  { value: "PA", label: "Pará" },
  { value: "PB", label: "Paraíba" },
  { value: "PR", label: "Paraná" },
  { value: "PE", label: "Pernambuco" },
  { value: "PI", label: "Piauí" },
  {
    value: "RJ",
    label: "Rio de Janeiro",
  },
  {
    value: "RN",
    label: "Rio Grande do Norte",
  },
  {
    value: "RS",
    label: "Rio Grande do Sul",
  },
  { value: "RO", label: "Rondônia" },
  { value: "RR", label: "Roraima" },
  {
    value: "SC",
    label: "Santa Catarina",
  },
  {
    value: "SP",
    label: "São Paulo",
  },
  { value: "SE", label: "Sergipe" },
  { value: "TO", label: "Tocantins" },
] as const;

export function obterLabelTipoImovel(
  tipo: string,
) {
  const tipoEncontrado =
    tiposImovel.find(
      (item) => item.value === tipo,
    );

  return tipoEncontrado?.label ?? tipo;
}

export function obterLabelStatusImovel(
  status: string,
) {
  const statusEncontrado =
    statusImovel.find(
      (item) => item.value === status,
    );

  return statusEncontrado?.label ?? status;
}