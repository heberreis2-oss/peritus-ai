export function justificativaTecnicaValida(
  valor:
    | string
    | null
    | undefined,
) {
  const texto =
    valor?.trim() ?? "";

  /*
   * Textos muito curtos não oferecem
   * memória técnica suficiente para
   * explicar uma decisão de não ajuste.
   */
  if (texto.length < 40) {
    return false;
  }

  const normalizado =
    texto
      .normalize("NFD")
      .replace(
        /[\u0300-\u036f]/g,
        "",
      )
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();

  const textosGenericos = [
    "sem ajuste",
    "sem ajustes",
    "compativel",
    "considerado compativel",
    "nao se aplica",
    "nao aplicavel",
    "sem diferenca",
    "sem diferencas",
    "sem observacao",
    "sem observacoes",
    "ok",
  ];

  if (
    textosGenericos.includes(
      normalizado,
    )
  ) {
    return false;
  }

  return true;
}