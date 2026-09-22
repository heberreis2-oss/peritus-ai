import type { ImovelActionState } from "@/actions/imovel";

export type ClienteOption = {
  id: string;
  codigo: string;
  nome: string;
};

export type ImovelFormData = {
  id?: string;

  clienteId: string;
  titulo: string;
  tipo: string;
  finalidade: string;

  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;

  latitude: string;
  longitude: string;

  areaTerreno: string;
  areaConstruida: string;
  areaPrivativa: string;

  quartos: string;
  suites: string;
  banheiros: string;
  vagas: string;
  anoConstrucao: string;

  padraoConstrutivo: string;
  conservacao: string;
  descricao: string;
  observacoes: string;
};

export type CampoFormulario =
  keyof Omit<ImovelFormData, "id">;

export type AtualizarCampo = (
  campo: CampoFormulario,
  valor: string,
) => void;

export type ErrosFormulario =
  ImovelActionState["erros"];

export type StatusMensagem =
  | {
      tipo: "sucesso" | "erro" | "info";
      mensagem: string;
    }
  | null;