export const DIAS_RETENCAO_TRABALHO = 60;
export const DIAS_LIXEIRA = 7;
export const DIAS_AVISO_VENCIMENTO = 7;

export function adicionarDias(
  data: Date,
  dias: number,
) {
  const resultado = new Date(data);
  resultado.setUTCDate(
    resultado.getUTCDate() + dias,
  );
  return resultado;
}

export function calcularNovaRetencao(
  referencia = new Date(),
) {
  return adicionarDias(
    referencia,
    DIAS_RETENCAO_TRABALHO,
  );
}

export function calcularExclusaoDefinitiva(
  referencia = new Date(),
) {
  return adicionarDias(
    referencia,
    DIAS_LIXEIRA,
  );
}

export function diasAte(
  data: Date,
  referencia = new Date(),
) {
  const diferenca =
    data.getTime() - referencia.getTime();

  return Math.max(
    0,
    Math.ceil(
      diferenca / (24 * 60 * 60 * 1000),
    ),
  );
}
