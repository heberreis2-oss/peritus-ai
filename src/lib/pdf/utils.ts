import { PDFFont } from "pdf-lib";

export function formatarData(data: Date | null) {
  if (!data) {
    return "Não informada";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(data);
}

export function formatarMoeda(valor: unknown) {
  if (valor === null || valor === undefined) {
    return "Não informado";
  }

  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    return "Não informado";
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(numero);
}

export function formatarEnum(valor: string | null) {
  if (!valor) {
    return "Não informado";
  }

  return valor
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letra) => letra.toUpperCase());
}

export function limparNomeArquivo(valor: string) {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

export function montarEndereco(imovel: {
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
  cep: string | null;
}) {
  const linha1 = [
    imovel.logradouro,
    imovel.numero,
    imovel.complemento,
  ]
    .filter(Boolean)
    .join(", ");

  const linha2 = [
    imovel.bairro,
    imovel.cidade,
    imovel.estado,
  ]
    .filter(Boolean)
    .join(" - ");

  const partes = [linha1, linha2];

  if (imovel.cep) {
    partes.push(`CEP ${imovel.cep}`);
  }

  return partes.filter(Boolean).join(" | ") || "Endereço não informado";
}

export function quebrarTexto(
  texto: string,
  fonte: PDFFont,
  tamanhoFonte: number,
  larguraMaxima: number,
) {
  const paragrafos = texto
    .replace(/\r/g, "")
    .split("\n");

  const linhas: string[] = [];

  for (const paragrafo of paragrafos) {
    if (!paragrafo.trim()) {
      linhas.push("");
      continue;
    }

    const palavras = paragrafo.trim().split(/\s+/);

    let linhaAtual = "";

    for (const palavra of palavras) {
      const tentativa = linhaAtual
        ? `${linhaAtual} ${palavra}`
        : palavra;

      if (
        fonte.widthOfTextAtSize(
          tentativa,
          tamanhoFonte,
        ) <= larguraMaxima
      ) {
        linhaAtual = tentativa;
        continue;
      }

      if (linhaAtual) {
        linhas.push(linhaAtual);
      }

      if (
        fonte.widthOfTextAtSize(
          palavra,
          tamanhoFonte,
        ) <= larguraMaxima
      ) {
        linhaAtual = palavra;
        continue;
      }

      let fragmento = "";

      for (const caractere of palavra) {
        const teste = fragmento + caractere;

        if (
          fonte.widthOfTextAtSize(
            teste,
            tamanhoFonte,
          ) <= larguraMaxima
        ) {
          fragmento = teste;
        } else {
          if (fragmento) {
            linhas.push(fragmento);
          }

          fragmento = caractere;
        }
      }

      linhaAtual = fragmento;
    }

    if (linhaAtual) {
      linhas.push(linhaAtual);
    }
  }

  return linhas;
}