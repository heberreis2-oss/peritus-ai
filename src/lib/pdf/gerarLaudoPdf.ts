import {
    PDFDocument,
    StandardFonts,
  } from "pdf-lib";
  
  import { CORES, PAGINA } from "./constants";
  import { PdfBuilder } from "./PdfBuilder";
  import {
    formatarData,
    formatarEnum,
    formatarMoeda,
    limparNomeArquivo,
    montarEndereco,
    quebrarTexto,
  } from "./utils";
  
  export type DadosLaudoPdf = {
    codigo: string;
    titulo: string;
    tipo: string;
    finalidade: string | null;
    dataEmissao: Date | null;
    valorAvaliado: unknown;
    metodoAvaliacao: string | null;
    grauFundamentacao: string | null;
    responsavelTecnico: string | null;
    registroProfissional: string | null;
    descricaoImovel: string | null;
    conclusao: string | null;
    observacoes: string | null;
    status: string;
  
    cliente: {
      codigo: string;
      nome: string;
      cpfCnpj: string | null;
      email: string | null;
      telefone: string | null;
      celular: string | null;
    } | null;
  
    imovel: {
      codigo: string;
      titulo: string;
      tipo: string | null;
      cep: string | null;
      logradouro: string | null;
      numero: string | null;
      complemento: string | null;
      bairro: string | null;
      cidade: string | null;
      estado: string | null;
      areaTerreno: unknown;
      areaConstruida: unknown;
      areaPrivativa: unknown;
    } | null;
  
    avaliacao: {
      codigo: string;
      titulo: string;
      status: string;
    } | null;
  };
  
  export type ResultadoLaudoPdf = {
    bytes: Uint8Array;
    nomeArquivo: string;
  };
  
  function formatarArea(valor: unknown) {
    if (valor === null || valor === undefined) {
      return "Não informada";
    }
  
    const numero = Number(valor);
  
    if (!Number.isFinite(numero)) {
      return "Não informada";
    }
  
    return `${numero.toLocaleString("pt-BR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })} m²`;
  }
  
  export async function gerarLaudoPdf(
    laudo: DadosLaudoPdf,
  ): Promise<ResultadoLaudoPdf> {
    const pdf = await PDFDocument.create();
  
    const fonte = await pdf.embedFont(
      StandardFonts.Helvetica,
    );
  
    const fonteNegrito = await pdf.embedFont(
      StandardFonts.HelveticaBold,
    );
  
    pdf.setTitle(laudo.titulo);
    pdf.setSubject(`Laudo ${laudo.codigo}`);
    pdf.setAuthor("PERITUS AI");
    pdf.setCreator("PERITUS AI");
    pdf.setProducer("PERITUS AI");
  
    const builder = new PdfBuilder(
      pdf,
      fonte,
      fonteNegrito,
      laudo.codigo,
    );
  
    builder.novaPagina();
  
    builder.tituloSecao(
      "1. Identificação do laudo",
    );
  
    builder.campo("Código", laudo.codigo);
    builder.campo("Título", laudo.titulo);
    builder.campo("Tipo", laudo.tipo);
  
    builder.campo(
      "Finalidade",
      formatarEnum(laudo.finalidade),
    );
  
    builder.campo(
      "Status",
      formatarEnum(laudo.status),
    );
  
    builder.campo(
      "Data de emissão",
      formatarData(laudo.dataEmissao),
    );
  
    builder.campo(
      "Valor avaliado",
      formatarMoeda(laudo.valorAvaliado),
    );
  
    builder.tituloSecao(
      "2. Identificação do cliente",
    );
  
    builder.campo(
      "Código do cliente",
      laudo.cliente?.codigo ??
        "Não informado",
    );
  
    builder.campo(
      "Nome",
      laudo.cliente?.nome ??
        "Não informado",
    );
  
    builder.campo(
      "CPF/CNPJ",
      laudo.cliente?.cpfCnpj ??
        "Não informado",
    );
  
    builder.campo(
      "E-mail",
      laudo.cliente?.email ??
        "Não informado",
    );
  
    builder.campo(
      "Telefone",
      laudo.cliente?.celular ??
        laudo.cliente?.telefone ??
        "Não informado",
    );
  
    builder.tituloSecao(
      "3. Identificação do imóvel",
    );
  
    builder.campo(
      "Código do imóvel",
      laudo.imovel?.codigo ??
        "Não informado",
    );
  
    builder.campo(
      "Título",
      laudo.imovel?.titulo ??
        "Não informado",
    );
  
    builder.campo(
      "Tipo",
      formatarEnum(
        laudo.imovel?.tipo ?? null,
      ),
    );
  
    builder.campo(
      "Endereço",
      laudo.imovel
        ? montarEndereco(laudo.imovel)
        : "Endereço não informado",
    );
  
    builder.campo(
      "Área do terreno",
      formatarArea(
        laudo.imovel?.areaTerreno,
      ),
    );
  
    builder.campo(
      "Área construída",
      formatarArea(
        laudo.imovel?.areaConstruida,
      ),
    );
  
    builder.campo(
      "Área privativa",
      formatarArea(
        laudo.imovel?.areaPrivativa,
      ),
    );
  
    if (laudo.avaliacao) {
      builder.tituloSecao(
        "4. Avaliação vinculada",
      );
  
      builder.campo(
        "Código",
        laudo.avaliacao.codigo,
      );
  
      builder.campo(
        "Título",
        laudo.avaliacao.titulo,
      );
  
      builder.campo(
        "Status",
        formatarEnum(
          laudo.avaliacao.status,
        ),
      );
    }
  
    builder.tituloSecao(
      "5. Informações técnicas",
    );
  
    builder.campo(
      "Método de avaliação",
      laudo.metodoAvaliacao ??
        "Não informado",
    );
  
    builder.campo(
      "Grau de fundamentação",
      laudo.grauFundamentacao ??
        "Não informado",
    );
  
    builder.campo(
      "Responsável técnico",
      laudo.responsavelTecnico ??
        "Não informado",
    );
  
    builder.campo(
      "Registro profissional",
      laudo.registroProfissional ??
        "Não informado",
    );
  
    builder.tituloSecao(
      "6. Descrição do imóvel",
    );
  
    builder.paragrafo(
      laudo.descricaoImovel ??
        "Descrição não informada.",
    );
  
    builder.tituloSecao("7. Conclusão");
  
    builder.paragrafo(
      laudo.conclusao ??
        "Conclusão não informada.",
    );
  
    builder.tituloSecao("8. Observações");
  
    builder.paragrafo(
      laudo.observacoes ??
        "Nenhuma observação informada.",
    );
  
    builder.assinatura(
      laudo.responsavelTecnico ??
        "Responsável técnico não informado",
      laudo.registroProfissional,
    );
  
    const capa = pdf.insertPage(0, [
      PAGINA.largura,
      PAGINA.altura,
    ]);
  
    capa.drawRectangle({
      x: 0,
      y: 0,
      width: PAGINA.largura,
      height: PAGINA.altura,
      color: CORES.branco,
    });
  
    capa.drawRectangle({
      x: 0,
      y: PAGINA.altura - 190,
      width: PAGINA.largura,
      height: 190,
      color: CORES.azul,
    });
  
    capa.drawText("PERITUS AI", {
      x: PAGINA.margemEsquerda,
      y: PAGINA.altura - 80,
      size: 25,
      font: fonteNegrito,
      color: CORES.branco,
    });
  
    capa.drawText(
      "LAUDO DE AVALIAÇÃO IMOBILIÁRIA",
      {
        x: PAGINA.margemEsquerda,
        y: PAGINA.altura - 128,
        size: 18,
        font: fonteNegrito,
        color: CORES.branco,
      },
    );
  
    const larguraConteudo =
      PAGINA.largura -
      PAGINA.margemEsquerda -
      PAGINA.margemDireita;
  
    const tituloCapa = quebrarTexto(
      laudo.titulo,
      fonteNegrito,
      22,
      larguraConteudo,
    );
  
    let yCapa = PAGINA.altura - 285;
  
    for (const linha of tituloCapa) {
      capa.drawText(linha, {
        x: PAGINA.margemEsquerda,
        y: yCapa,
        size: 22,
        font: fonteNegrito,
        color: CORES.texto,
      });
  
      yCapa -= 30;
    }
  
    capa.drawLine({
      start: {
        x: PAGINA.margemEsquerda,
        y: yCapa - 5,
      },
      end: {
        x:
          PAGINA.largura -
          PAGINA.margemDireita,
        y: yCapa - 5,
      },
      thickness: 2,
      color: CORES.azul,
    });
  
    yCapa -= 48;
  
    const dadosCapa = [
      `Código: ${laudo.codigo}`,
      `Cliente: ${
        laudo.cliente?.nome ??
        "Não informado"
      }`,
      `Imóvel: ${
        laudo.imovel?.titulo ??
        "Não informado"
      }`,
      `Finalidade: ${formatarEnum(
        laudo.finalidade,
      )}`,
      `Data de emissão: ${formatarData(
        laudo.dataEmissao,
      )}`,
      `Valor avaliado: ${formatarMoeda(
        laudo.valorAvaliado,
      )}`,
    ];
  
    for (const linha of dadosCapa) {
      capa.drawText(linha, {
        x: PAGINA.margemEsquerda,
        y: yCapa,
        size: 11,
        font: fonte,
        color: CORES.texto,
      });
  
      yCapa -= 24;
    }
  
    const responsavelCapa = `${
      laudo.responsavelTecnico ??
      "Responsável técnico não informado"
    }${
      laudo.registroProfissional
        ? ` - ${laudo.registroProfissional}`
        : ""
    }`;
  
    capa.drawText(responsavelCapa, {
      x: PAGINA.margemEsquerda,
      y: 72,
      size: 10,
      font: fonteNegrito,
      color: CORES.azul,
    });
  
    capa.drawLine({
      start: {
        x: PAGINA.margemEsquerda,
        y: 38,
      },
      end: {
        x:
          PAGINA.largura -
          PAGINA.margemDireita,
        y: 38,
      },
      thickness: 0.7,
      color: CORES.borda,
    });
  
    capa.drawText(
      "Documento gerado pelo PERITUS AI",
      {
        x: PAGINA.margemEsquerda,
        y: 23,
        size: 8,
        font: fonte,
        color: CORES.secundario,
      },
    );
  
    builder.adicionarPaginacaoTotal();
  
    const bytes = await pdf.save();
  
    const nomeArquivo = `${limparNomeArquivo(
      laudo.codigo,
    )}-${
      limparNomeArquivo(laudo.titulo) ||
      "laudo"
    }.pdf`;
  
    return {
      bytes,
      nomeArquivo,
    };
  }