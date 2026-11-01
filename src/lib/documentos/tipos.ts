export const TIPOS_DOCUMENTO_IMOVEL = [
  { valor: "MATRICULA", label: "Matrícula / certidão registral" },
  { valor: "IPTU", label: "IPTU / cadastro municipal" },
  { valor: "ESCRITURA", label: "Escritura / contrato" },
  { valor: "PLANTA", label: "Planta / croqui" },
  { valor: "CERTIDAO", label: "Certidão" },
  { valor: "DECLARACAO", label: "Declaração" },
  { valor: "OUTRO", label: "Outro documento" },
] as const;

export function labelTipoDocumento(tipo: string) {
  return TIPOS_DOCUMENTO_IMOVEL.find((item) => item.valor === tipo)?.label ?? tipo;
}
