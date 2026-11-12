import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export type DadosRegistroColetaIa = {
  titulo?: string;
  fonte?: string;
  origem?: string;
  url: string;
  dataColeta?: string;
  dataPublicacao?: string;
  endereco?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  tipoImovel?: string;
  areaTerreno?: number | null;
  areaConstruida?: number | null;
  areaPrivativa?: number | null;
  valorOferta?: number | null;
  observacoesFonte?: string;
};

function texto(valor: unknown) {
  if (valor === null || valor === undefined || valor === "") return "Não informado";
  return String(valor)
    .replace(/[\r\n]+/g, " ")
    .replace(/[^\x20-\x7e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022]/g, "?")
    .trim();
}

function quebrarLinha(conteudo: string, limite = 92) {
  const palavras = conteudo.split(/\s+/);
  const linhas: string[] = [];
  let atual = "";
  for (const palavra of palavras) {
    if ((`${atual} ${palavra}`).trim().length <= limite) {
      atual = `${atual} ${palavra}`.trim();
    } else {
      if (atual) linhas.push(atual);
      atual = palavra;
    }
  }
  if (atual) linhas.push(atual);
  return linhas.length ? linhas : [""];
}

export async function gerarRegistroColetaPdf(dados: DadosRegistroColetaIa) {
  const pdf = await PDFDocument.create();
  const fonteNormal = await pdf.embedFont(StandardFonts.Helvetica);
  const fonteNegrito = await pdf.embedFont(StandardFonts.HelveticaBold);
  let pagina = pdf.addPage();
  let y = 795;

  const novaPagina = () => {
    pagina = pdf.addPage();
    y = 795;
  };

  const escrever = (conteudo: string, negrito = false, tamanho = 10) => {
    for (const linha of quebrarLinha(texto(conteudo))) {
      if (y < 55) novaPagina();
      pagina.drawText(linha, {
        x: 48,
        y,
        size: tamanho,
        font: negrito ? fonteNegrito : fonteNormal,
        color: rgb(0.12, 0.16, 0.22),
      });
      y -= tamanho + 5;
    }
  };

  escrever("PERITUS — REGISTRO DE COLETA DE AMOSTRA", true, 15);
  y -= 8;
  escrever("Documento gerado automaticamente pelo PERITUS a partir dos dados retornados pela pesquisa inteligente.");
  escrever("Este registro preserva os dados e a URL informados na coleta, mas não representa captura nem cópia da página original.");
  y -= 10;

  const campos: Array<[string, unknown]> = [
    ["Título", dados.titulo],
    ["Fonte", dados.fonte],
    ["Origem", dados.origem],
    ["URL original", dados.url],
    ["Data da coleta", dados.dataColeta],
    ["Data de publicação informada pela fonte", dados.dataPublicacao],
    ["Tipo do imóvel", dados.tipoImovel],
    ["Endereço", dados.endereco],
    ["Bairro", dados.bairro],
    ["Cidade/UF", [dados.cidade, dados.estado].filter(Boolean).join("/")],
    ["Área do terreno (m²)", dados.areaTerreno],
    ["Área construída (m²)", dados.areaConstruida],
    ["Área privativa (m²)", dados.areaPrivativa],
    ["Valor de oferta (R$)", dados.valorOferta],
    ["Informações factuais da fonte", dados.observacoesFonte],
  ];

  for (const [rotulo, valor] of campos) {
    escrever(`${rotulo}:`, true);
    escrever(texto(valor));
    y -= 4;
  }

  y -= 6;
  escrever("Limitação da evidência:", true);
  escrever("A disponibilidade e o conteúdo do anúncio podem mudar ou desaparecer. O avaliador deve conferir a fonte e, quando necessário, anexar manualmente uma captura ou PDF da página original.");

  return pdf.save({ useObjectStreams: false });
}
