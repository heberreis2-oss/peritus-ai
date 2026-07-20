import { rgb } from "pdf-lib";

export const PAGINA = {
  largura: 595.28,
  altura: 841.89,

  margemSuperior: 58,
  margemInferior: 58,
  margemEsquerda: 52,
  margemDireita: 52,
};

export const CORES = {
  azul: rgb(0.08, 0.25, 0.48),

  azulClaro: rgb(0.91, 0.95, 0.99),

  texto: rgb(0.12, 0.16, 0.22),

  secundario: rgb(0.36, 0.40, 0.46),

  borda: rgb(0.82, 0.85, 0.89),

  branco: rgb(1, 1, 1),
};