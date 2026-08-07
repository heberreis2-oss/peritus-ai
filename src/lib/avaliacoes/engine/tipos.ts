import type {
  OpcaoMetodoAvaliacao,
} from "@/lib/avaliacoes/metodosPermitidos";

export type MetodoAvaliacao =
  OpcaoMetodoAvaliacao["value"];

export type NivelConfiancaEngine =
  | "alto"
  | "medio"
  | "baixo";

export type SeveridadeAlertaTecnico =
  | "informativo"
  | "atencao"
  | "critico";

export type EntradaEngineAvaliacao = {
  tipoImovel?: string | null;
  finalidade?: string | null;
};

export type AlertaTecnico = {
  codigo: string;
  severidade: SeveridadeAlertaTecnico;
  titulo: string;
  mensagem: string;
  campoRelacionado?: keyof EntradaEngineAvaliacao;
};

export type BloqueioTecnico = {
  codigo: string;
  severidade: "critico";
  titulo: string;
  mensagem: string;
  campoRelacionado?: keyof EntradaEngineAvaliacao;
};

export type ResultadoEngineAvaliacao = {
  /**
   * Opções tecnicamente compatíveis com o contexto informado.
   */
  metodosPermitidos: OpcaoMetodoAvaliacao[];

  /**
   * Método prioritário indicado pelo Engine.
   */
  metodoRecomendado: MetodoAvaliacao | null;

  /**
   * Métodos permitidos que não foram definidos como prioritários.
   */
  metodosAlternativos: MetodoAvaliacao[];

  /**
   * Campo legado, mantido temporariamente para não quebrar
   * componentes que ainda utilizam `justificativa`.
   */
  justificativa: string | null;

  /**
   * Justificativa técnica oficial da decisão do Engine.
   */
  justificativaTecnica: string | null;

  /**
   * Avisos que não impedem o avanço da avaliação.
   */
  alertas: AlertaTecnico[];

  /**
   * Inconsistências que devem impedir o avanço do fluxo.
   */
  bloqueios: BloqueioTecnico[];

  /**
   * Grau de segurança da recomendação produzida.
   */
  nivelConfianca: NivelConfiancaEngine;
};

export type ResultadoRecomendacaoMetodo = {
  metodo: MetodoAvaliacao | null;
  justificativa: string | null;
  nivelConfianca: NivelConfiancaEngine;
};