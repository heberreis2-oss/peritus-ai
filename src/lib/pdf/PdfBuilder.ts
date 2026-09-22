import {
    PDFDocument,
    PDFFont,
    PDFPage,
    rgb,
  } from "pdf-lib";
  
  import { CORES, PAGINA } from "./constants";
  import { quebrarTexto } from "./utils";
  
  type OpcoesCampo = {
    rotulo?: string;
    tamanhoRotulo?: number;
    tamanhoValor?: number;
    alturaLinha?: number;
    espacamentoFinal?: number;
  };
  
  type OpcoesParagrafo = {
    tamanhoFonte?: number;
    alturaLinha?: number;
    espacamentoFinal?: number;
    recuoPrimeiraLinha?: number;
    alinhamento?: "esquerda" | "centro";
  };
  
  type OpcoesTituloSecao = {
    tamanhoFonte?: number;
    altura?: number;
    espacamentoDepois?: number;
  };
  
  export class PdfBuilder {
    private pagina!: PDFPage;
    private y = 0;
    private numeroPagina = 0;
  
    public readonly larguraConteudo =
      PAGINA.largura -
      PAGINA.margemEsquerda -
      PAGINA.margemDireita;
  
    constructor(
      private readonly pdf: PDFDocument,
      private readonly fonte: PDFFont,
      private readonly fonteNegrito: PDFFont,
      private readonly codigoLaudo: string,
    ) {}
  
    public get paginaAtual() {
      return this.pagina;
    }
  
    public get posicaoY() {
      return this.y;
    }
  
    public get quantidadePaginas() {
      return this.pdf.getPageCount();
    }
  
    public definirPosicaoY(valor: number) {
      this.y = valor;
    }
  
    public moverY(valor: number) {
      this.y += valor;
    }
  
    public novaPagina() {
      this.pagina = this.pdf.addPage([
        PAGINA.largura,
        PAGINA.altura,
      ]);
  
      this.numeroPagina += 1;
  
      this.desenharCabecalho();
      this.desenharRodape();
  
      this.y =
        PAGINA.altura -
        PAGINA.margemSuperior -
        20;
  
      return this.pagina;
    }
  
    public garantirEspaco(alturaNecessaria: number) {
      if (
        this.y - alturaNecessaria <
        PAGINA.margemInferior
      ) {
        this.novaPagina();
      }
    }
  
    public tituloSecao(
      titulo: string,
      opcoes: OpcoesTituloSecao = {},
    ) {
      const tamanhoFonte =
        opcoes.tamanhoFonte ?? 13;
      const altura = opcoes.altura ?? 28;
      const espacamentoDepois =
        opcoes.espacamentoDepois ?? 12;
  
      this.garantirEspaco(
        altura + espacamentoDepois + 8,
      );
  
      this.pagina.drawRectangle({
        x: PAGINA.margemEsquerda,
        y: this.y - altura + 6,
        width: this.larguraConteudo,
        height: altura,
        color: CORES.azulClaro,
        borderColor: CORES.borda,
        borderWidth: 0.7,
      });
  
      this.pagina.drawText(titulo, {
        x: PAGINA.margemEsquerda + 10,
        y: this.y - altura + 15,
        size: tamanhoFonte,
        font: this.fonteNegrito,
        color: CORES.azul,
      });
  
      this.y -= altura + espacamentoDepois;
    }
  
    public campo(
      rotulo: string,
      valor: string,
      opcoes: OpcoesCampo = {},
    ) {
      const tamanhoRotulo =
        opcoes.tamanhoRotulo ?? 9;
      const tamanhoValor =
        opcoes.tamanhoValor ?? 10;
      const alturaLinha =
        opcoes.alturaLinha ?? 14;
      const espacamentoFinal =
        opcoes.espacamentoFinal ?? 7;
  
      const valorFinal =
        valor.trim() || "Não informado";
  
      const linhasValor = quebrarTexto(
        valorFinal,
        this.fonte,
        tamanhoValor,
        this.larguraConteudo,
      );
  
      const alturaNecessaria =
        15 +
        linhasValor.length * alturaLinha +
        espacamentoFinal;
  
      this.garantirEspaco(alturaNecessaria);
  
      this.pagina.drawText(
        rotulo.toUpperCase(),
        {
          x: PAGINA.margemEsquerda,
          y: this.y,
          size: tamanhoRotulo,
          font: this.fonteNegrito,
          color: CORES.secundario,
        },
      );
  
      this.y -= 15;
  
      for (const linha of linhasValor) {
        this.pagina.drawText(
          linha || " ",
          {
            x: PAGINA.margemEsquerda,
            y: this.y,
            size: tamanhoValor,
            font: this.fonte,
            color: CORES.texto,
          },
        );
  
        this.y -= alturaLinha;
      }
  
      this.y -= espacamentoFinal;
    }
  
    public paragrafo(
      texto: string,
      opcoes: OpcoesParagrafo = {},
    ) {
      const tamanhoFonte =
        opcoes.tamanhoFonte ?? 10;
      const alturaLinha =
        opcoes.alturaLinha ?? 15;
      const espacamentoFinal =
        opcoes.espacamentoFinal ?? 8;
      const recuoPrimeiraLinha =
        opcoes.recuoPrimeiraLinha ?? 0;
      const alinhamento =
        opcoes.alinhamento ?? "esquerda";
  
      const textoFinal =
        texto.trim() || "Não informado.";
  
      const linhas = quebrarTexto(
        textoFinal,
        this.fonte,
        tamanhoFonte,
        this.larguraConteudo -
          recuoPrimeiraLinha,
      );
  
      linhas.forEach((linha, indice) => {
        this.garantirEspaco(
          alturaLinha + 4,
        );
  
        const recuo =
          indice === 0
            ? recuoPrimeiraLinha
            : 0;
  
        let x =
          PAGINA.margemEsquerda + recuo;
  
        if (alinhamento === "centro") {
          const largura =
            this.fonte.widthOfTextAtSize(
              linha || " ",
              tamanhoFonte,
            );
  
          x =
            (PAGINA.largura - largura) / 2;
        }
  
        this.pagina.drawText(
          linha || " ",
          {
            x,
            y: this.y,
            size: tamanhoFonte,
            font: this.fonte,
            color: CORES.texto,
          },
        );
  
        this.y -= alturaLinha;
      });
  
      this.y -= espacamentoFinal;
    }
  
    public textoNegrito(
      texto: string,
      tamanhoFonte = 10,
    ) {
      const linhas = quebrarTexto(
        texto,
        this.fonteNegrito,
        tamanhoFonte,
        this.larguraConteudo,
      );
  
      for (const linha of linhas) {
        this.garantirEspaco(
          tamanhoFonte + 8,
        );
  
        this.pagina.drawText(
          linha || " ",
          {
            x: PAGINA.margemEsquerda,
            y: this.y,
            size: tamanhoFonte,
            font: this.fonteNegrito,
            color: CORES.texto,
          },
        );
  
        this.y -= tamanhoFonte + 5;
      }
    }
  
    public linhaHorizontal(
      espacamentoAntes = 0,
      espacamentoDepois = 12,
    ) {
      this.garantirEspaco(
        espacamentoAntes +
          espacamentoDepois +
          2,
      );
  
      this.y -= espacamentoAntes;
  
      this.pagina.drawLine({
        start: {
          x: PAGINA.margemEsquerda,
          y: this.y,
        },
        end: {
          x:
            PAGINA.largura -
            PAGINA.margemDireita,
          y: this.y,
        },
        thickness: 0.7,
        color: CORES.borda,
      });
  
      this.y -= espacamentoDepois;
    }
  
    public espacamento(altura: number) {
      this.garantirEspaco(altura);
      this.y -= altura;
    }
  
    public assinatura(
      responsavelTecnico: string,
      registroProfissional?: string | null,
    ) {
      this.garantirEspaco(115);
      this.y -= 15;
  
      this.pagina.drawLine({
        start: {
          x:
            PAGINA.margemEsquerda + 55,
          y: this.y,
        },
        end: {
          x:
            PAGINA.largura -
            PAGINA.margemDireita -
            55,
          y: this.y,
        },
        thickness: 0.8,
        color: CORES.texto,
      });
  
      this.y -= 18;
  
      const nome =
        responsavelTecnico.trim() ||
        "Responsável técnico não informado";
  
      this.desenharTextoCentralizado(
        nome,
        this.fonteNegrito,
        10,
        CORES.texto,
      );
  
      if (registroProfissional?.trim()) {
        this.y -= 15;
  
        this.desenharTextoCentralizado(
          registroProfissional,
          this.fonte,
          9,
          CORES.secundario,
        );
      }
    }
  
    public adicionarPaginacaoTotal() {
      const paginas = this.pdf.getPages();
      const total = paginas.length;
  
      paginas.forEach(
        (paginaAtual, indice) => {
          const numeroAtual = indice + 1;
          const texto = `${numeroAtual} de ${total}`;
          const largura =
            this.fonte.widthOfTextAtSize(
              texto,
              8,
            );
  
          paginaAtual.drawRectangle({
            x:
              PAGINA.largura -
              PAGINA.margemDireita -
              largura -
              4,
            y: 18,
            width: largura + 8,
            height: 14,
            color: rgb(1, 1, 1),
          });
  
          paginaAtual.drawText(texto, {
            x:
              PAGINA.largura -
              PAGINA.margemDireita -
              largura,
            y: 23,
            size: 8,
            font: this.fonte,
            color: CORES.secundario,
          });
        },
      );
    }
  
    private desenharCabecalho() {
      this.pagina.drawRectangle({
        x: 0,
        y: PAGINA.altura - 38,
        width: PAGINA.largura,
        height: 38,
        color: CORES.azul,
      });
  
      this.pagina.drawText("PERITUS AI", {
        x: PAGINA.margemEsquerda,
        y: PAGINA.altura - 25,
        size: 12,
        font: this.fonteNegrito,
        color: CORES.branco,
      });
  
      const textoCodigo =
        `Laudo ${this.codigoLaudo}`;
  
      const larguraCodigo =
        this.fonteNegrito.widthOfTextAtSize(
          textoCodigo,
          9,
        );
  
      this.pagina.drawText(textoCodigo, {
        x:
          PAGINA.largura -
          PAGINA.margemDireita -
          larguraCodigo,
        y: PAGINA.altura - 24,
        size: 9,
        font: this.fonteNegrito,
        color: CORES.branco,
      });
    }
  
    private desenharRodape() {
      this.pagina.drawLine({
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
  
      this.pagina.drawText(
        "Documento gerado pelo PERITUS AI",
        {
          x: PAGINA.margemEsquerda,
          y: 23,
          size: 8,
          font: this.fonte,
          color: CORES.secundario,
        },
      );
  
      const paginaTexto =
        `Página ${this.numeroPagina}`;
  
      const largura =
        this.fonte.widthOfTextAtSize(
          paginaTexto,
          8,
        );
  
      this.pagina.drawText(paginaTexto, {
        x:
          PAGINA.largura -
          PAGINA.margemDireita -
          largura,
        y: 23,
        size: 8,
        font: this.fonte,
        color: CORES.secundario,
      });
    }
  
    private desenharTextoCentralizado(
      texto: string,
      fonte: PDFFont,
      tamanhoFonte: number,
      cor: ReturnType<typeof rgb>,
    ) {
      const largura =
        fonte.widthOfTextAtSize(
          texto,
          tamanhoFonte,
        );
  
      this.pagina.drawText(texto, {
        x:
          (PAGINA.largura - largura) / 2,
        y: this.y,
        size: tamanhoFonte,
        font: fonte,
        color: cor,
      });
    }
  }