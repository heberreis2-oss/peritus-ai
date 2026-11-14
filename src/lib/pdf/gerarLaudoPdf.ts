import chromium from "@sparticuz/chromium-min";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import { degrees, PDFDocument, rgb, StandardFonts } from "pdf-lib";
import puppeteer, {
  type Browser,
  type CookieData,
  type Page,
} from "puppeteer-core";
import { interpretarReferencia, lerArquivo } from "@/lib/arquivos/storage";
import { labelTipoDocumento } from "@/lib/documentos/tipos";
import { prisma } from "@/lib/prisma";

type ModoPdf =
  | "rascunho"
  | "final";

type GerarLaudoPdfParams = {
  avaliacaoId: string;
  laudoId?: string;
  dataEmissao?: Date;
  baseUrl: string;
  cookie?: string | null;
  modo?: ModoPdf;
  pendencias?: string[];
};

function quebrarTexto(texto: string, limite = 88) {
  const palavras = texto.replace(/\s+/g, " ").trim().split(" ");
  const linhas: string[] = [];
  let linha = "";
  for (const palavra of palavras) {
    const candidata = linha ? `${linha} ${palavra}` : palavra;
    if (candidata.length > limite && linha) {
      linhas.push(linha);
      linha = palavra;
    } else {
      linha = candidata;
    }
  }
  if (linha) linhas.push(linha);
  return linhas;
}

async function anexarDocumentosImovel(pdfBase: Buffer, avaliacaoId: string, modoRascunho: boolean) {
  const avaliacao = await prisma.avaliacao.findUnique({
    where: { id: avaliacaoId },
    select: {
      imovel: {
        select: {
          documentos: {
            where: { incluirNoLaudo: true },
            orderBy: [{ ordem: "asc" }, { criadoEm: "asc" }],
          },
        },
      },
    },
  });
  const documentos = avaliacao?.imovel?.documentos ?? [];
  if (documentos.length === 0) return pdfBase;

  const destino = await PDFDocument.load(pdfBase);
  const fonte = await destino.embedFont(StandardFonts.Helvetica);
  const fonteNegrito = await destino.embedFont(StandardFonts.HelveticaBold);

  for (const [indice, documento] of documentos.entries()) {
    const referencia = interpretarReferencia(documento.arquivo);
    if (!referencia || referencia.categoria !== "documentos") {
      throw new Error(`O anexo documental "${documento.titulo}" possui uma referência inválida.`);
    }
    const { bytes } = await lerArquivo("documentos", referencia.chave);
    const hash = createHash("sha256").update(bytes).digest("hex");
    if (hash !== documento.hashSha256) {
      throw new Error(`A integridade do anexo documental "${documento.titulo}" não pôde ser confirmada.`);
    }

    const capa = destino.addPage([595.28, 841.89]);
    capa.drawText(`ANEXO DOCUMENTAL ${indice + 1}`, { x: 48, y: 770, size: 11, font: fonteNegrito, color: rgb(0.12, 0.29, 0.55) });
    capa.drawText(documento.titulo, { x: 48, y: 720, size: 20, font: fonteNegrito, color: rgb(0.08, 0.1, 0.15), maxWidth: 500 });
    capa.drawText(labelTipoDocumento(documento.tipo), { x: 48, y: 685, size: 11, font: fonteNegrito, color: rgb(0.3, 0.34, 0.42) });
    let y = 640;
    for (const bloco of [
      documento.descricao ? `Dados verificados: ${documento.descricao}` : null,
      documento.analise ? `Análise e limitações: ${documento.analise}` : null,
      `Arquivo original preservado no dossiê. Integridade SHA-256: ${documento.hashSha256}`,
    ].filter((item): item is string => Boolean(item))) {
      for (const linha of quebrarTexto(bloco)) {
        capa.drawText(linha, { x: 48, y, size: 10, font: fonte, color: rgb(0.18, 0.2, 0.25) });
        y -= 15;
      }
      y -= 14;
    }

    let origem: PDFDocument;
    try {
      origem = await PDFDocument.load(bytes);
    } catch {
      throw new Error(`O anexo documental "${documento.titulo}" não pôde ser incorporado ao PDF.`);
    }
    const paginas = await destino.copyPages(origem, origem.getPageIndices());
    for (const pagina of paginas) {
      destino.addPage(pagina);
      const { width, height } = pagina.getSize();
      pagina.drawText(`ANEXO DOCUMENTAL ${indice + 1} — ${documento.titulo}`, {
        x: 24,
        y: 14,
        size: 7,
        font: fonte,
        color: rgb(0.25, 0.28, 0.34),
        maxWidth: Math.max(width - 48, 100),
      });
      if (modoRascunho) {
        pagina.drawText("RASCUNHO", {
          x: width * 0.18,
          y: height * 0.42,
          size: Math.max(38, Math.min(width, height) * 0.1),
          font: fonteNegrito,
          color: rgb(0.75, 0.1, 0.1),
          opacity: 0.18,
          rotate: degrees(35),
        });
      }
    }
  }

  return Buffer.from(await destino.save());
}

async function aplicarMarcaDaguaRascunho(pdfBase: Buffer) {
  const documento = await PDFDocument.load(pdfBase);
  const fonte = await documento.embedFont(StandardFonts.HelveticaBold);
  const texto = "RASCUNHO";

  for (const pagina of documento.getPages()) {
    const { width, height } = pagina.getSize();
    const tamanho = Math.max(64, Math.min(width, height) * 0.13);
    const larguraTexto = fonte.widthOfTextAtSize(texto, tamanho);

    pagina.drawText(texto, {
      x: (width - larguraTexto) / 2,
      y: height * 0.43,
      size: tamanho,
      font: fonte,
      color: rgb(0.73, 0.11, 0.11),
      opacity: 0.14,
      rotate: degrees(32),
    });
  }

  return Buffer.from(await documento.save());
}

function escaparHtml(
  valor: string,
) {
  return valor
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function transformarCookie(
  cookie: string | null | undefined,
  baseUrl: string,
): CookieData[] {
  if (!cookie) {
    return [];
  }

  const url =
    new URL(baseUrl);

  const cookies: CookieData[] =
    [];

  const itens =
    cookie
      .split(";")
      .map((item) =>
        item.trim(),
      )
      .filter(Boolean);

  for (const item of itens) {
    const separador =
      item.indexOf("=");

    if (separador <= 0) {
      continue;
    }

    const nome =
      item
        .slice(
          0,
          separador,
        )
        .trim();

    const valor =
      item.slice(
        separador + 1,
      );

    if (!nome) {
      continue;
    }

    cookies.push({
      name: nome,
      value: valor,
      domain: url.hostname,
      path: "/",
      secure:
        url.protocol === "https:",
      httpOnly: true,
    });
  }

  return cookies;
}

function criarCssPdf() {
  return `
    @media print {
      .laudo-cabecalho,
      .laudo-rodape {
        display: none !important;
      }

      [data-laudo-marca-rascunho="true"] {
        display: none !important;
      }
    }
  `;
}

function criarScriptPagina(
  modoRascunho: boolean,
  pendencias: string[],
) {
  const pendenciasJson =
    JSON.stringify(
      pendencias,
    ).replace(
      /<\/script/gi,
      "<\\/script",
    );

  return `
    (() => {
      const texto =
        document.body.innerText;

      const codigo =
        texto.match(
          /AVL-\\d{8}-[A-Z0-9]+/
        )?.[0];

      document.title =
        codigo || "Avaliação";

      ${
        modoRascunho
          ? `
      const itensPendentes =
        ${pendenciasJson};

      const aviso =
        document.createElement(
          "section"
        );

      aviso.setAttribute(
        "data-pdf-rascunho",
        "true"
      );

      aviso.style.cssText = \`
        margin: 0 0 18px 0;
        padding: 14px 16px;
        border: 1px solid #fca5a5;
        border-left: 5px solid #dc2626;
        background: #fef2f2;
        color: #7f1d1d;
        font-family: Arial, Helvetica, sans-serif;
        font-size: 12px;
        line-height: 1.5;
      \`;

      const titulo =
        document.createElement(
          "strong"
        );

      titulo.textContent =
        "DOCUMENTO EM RASCUNHO — SEM VALIDADE TÉCNICA";

      aviso.appendChild(
        titulo
      );

      if (
        itensPendentes.length >
        0
      ) {
        const lista =
          document.createElement(
            "ul"
          );

        lista.style.cssText = \`
          margin: 8px 0 0 18px;
          padding: 0;
        \`;

        for (
          const item of
          itensPendentes
        ) {
          const li =
            document.createElement(
              "li"
            );

          li.textContent =
            item;

          lista.appendChild(
            li
          );
        }

        aviso.appendChild(
          lista
        );
      }

      document.body.prepend(
        aviso
      );
      `
          : ""
      }

      window.dispatchEvent(
        new Event(
          "resize"
        )
      );
    })();
  `;
}

function criarCabecalho(
  codigoAvaliacao: string,
  modoRascunho: boolean,
) {
  return `
    <div style="
      width: 100%;
      margin: 0 15mm;
      padding-bottom: 3px;

      border-bottom:
        1px solid #d4d4d8;

      font-family:
        Arial,
        Helvetica,
        sans-serif;

      font-size:
        8px;

      color:
        #52525b;

      display:
        flex;

      justify-content:
        space-between;

      align-items:
        center;
    ">
      <span style="
        font-weight: 700;
        letter-spacing: 0.12em;
        color: #18181b;
      ">
        PERITUS
      </span>

      <span>
        ${escaparHtml(
          codigoAvaliacao,
        )}
        ${
          modoRascunho
            ? " — RASCUNHO"
            : ""
        }
      </span>
    </div>
  `;
}

function criarRodape(
  modoRascunho: boolean,
  ehLaudoJudicial: boolean,
) {
  const descricao =
    modoRascunho
      ? "RASCUNHO — Documento sem validade técnica"
      : ehLaudoJudicial
        ? "Parecer Técnico de Avaliação Mercadológica — Judicial"
        : "Parecer Técnico de Avaliação Mercadológica";

  const cor =
    modoRascunho
      ? "#b91c1c"
      : "#71717a";

  return `
    <div style="
      width: 100%;
      margin: 0 15mm;
      padding-top: 3px;

      border-top:
        1px solid #d4d4d8;

      font-family:
        Arial,
        Helvetica,
        sans-serif;

      font-size:
        8px;

      color:
        ${cor};

      display:
        flex;

      justify-content:
        space-between;

      align-items:
        center;
    ">
      <span>
        ${escaparHtml(
          descricao,
        )}
      </span>

      <span>
        Página
        <span class="pageNumber"></span>
        de
        <span class="totalPages"></span>
      </span>
    </div>
  `;
}

type ConfiguracaoNavegador = {
  executablePath: string;
  args: string[];
};

const CHROMIUM_PACK_PADRAO =
  "https://github.com/Sparticuz/chromium/releases/download/v149.0.0/chromium-v149.0.0-pack.x64.tar";

async function obterConfiguracaoNavegador(): Promise<ConfiguracaoNavegador> {
  /*
   * @sparticuz/chromium-min é usado no ambiente Linux/serverless
   * (Netlify). O pacote binário fica fora da Function e é obtido
   * do release oficial na primeira execução de cada instância.
   * Em desenvolvimento local no Windows, ele não
   * fornece um executável Windows válido; por isso utilizamos
   * Chrome/Edge já instalado na máquina.
   */
  if (process.platform !== "win32") {
    return {
      executablePath:
        await chromium.executablePath(
          process.env.CHROMIUM_PACK_URL?.trim() ||
            CHROMIUM_PACK_PADRAO,
        ),
      args:
        chromium.args,
    };
  }

  const caminhosPossiveis = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    process.env.CHROME_PATH,

    process.env.LOCALAPPDATA
      ? path.join(
          process.env.LOCALAPPDATA,
          "Google",
          "Chrome",
          "Application",
          "chrome.exe",
        )
      : null,

    process.env.PROGRAMFILES
      ? path.join(
          process.env.PROGRAMFILES,
          "Google",
          "Chrome",
          "Application",
          "chrome.exe",
        )
      : null,

    process.env["PROGRAMFILES(X86)"]
      ? path.join(
          process.env["PROGRAMFILES(X86)"],
          "Google",
          "Chrome",
          "Application",
          "chrome.exe",
        )
      : null,

    process.env.PROGRAMFILES
      ? path.join(
          process.env.PROGRAMFILES,
          "Microsoft",
          "Edge",
          "Application",
          "msedge.exe",
        )
      : null,

    process.env["PROGRAMFILES(X86)"]
      ? path.join(
          process.env["PROGRAMFILES(X86)"],
          "Microsoft",
          "Edge",
          "Application",
          "msedge.exe",
        )
      : null,
  ].filter(
    (valor): valor is string =>
      Boolean(valor),
  );

  const executablePath =
    caminhosPossiveis.find(
      (caminho) =>
        existsSync(caminho),
    );

  if (!executablePath) {
    throw new Error(
      [
        "Não foi encontrado um navegador compatível para gerar o PDF no Windows.",
        "Instale Google Chrome ou Microsoft Edge,",
        "ou defina PUPPETEER_EXECUTABLE_PATH com o caminho do executável.",
      ].join(" "),
    );
  }

  return {
    executablePath,
    args: [
      "--disable-dev-shm-usage",
    ],
  };
}

async function aguardarImagens(
  page: Page,
) {
  await page.evaluate(
    async () => {
      /*
       * Fontes não devem bloquear
       * indefinidamente a geração.
       */
      await Promise.race([
        document.fonts.ready,
        new Promise<void>(
          (resolve) => {
            window.setTimeout(
              resolve,
              2_000,
            );
          },
        ),
      ]);

      const imagens =
        Array.from(
          document.images,
        );

      /*
       * Cada imagem recebe um limite
       * curto. Assim uma imagem externa
       * problemática não segura todo o PDF.
       */
      await Promise.all(
        imagens.map(
          async (imagem) => {
            if (
              imagem.complete &&
              imagem.naturalWidth >
                0
            ) {
              return;
            }

            await Promise.race([
              (async () => {
                try {
                  await imagem.decode();
                } catch {
                  await new Promise<void>(
                    (resolve) => {
                      const finalizar =
                        () =>
                          resolve();

                      imagem.addEventListener(
                        "load",
                        finalizar,
                        {
                          once: true,
                        },
                      );

                      imagem.addEventListener(
                        "error",
                        finalizar,
                        {
                          once: true,
                        },
                      );
                    },
                  );
                }
              })(),
              new Promise<void>(
                (resolve) => {
                  window.setTimeout(
                    resolve,
                    3_000,
                  );
                },
              ),
            ]);
          },
        ),
      );
    },
  );
}

export async function gerarLaudoPdf({
  avaliacaoId,
  laudoId,
  dataEmissao,
  baseUrl,
  cookie,
  modo = "rascunho",
  pendencias = [],
}: GerarLaudoPdfParams): Promise<Buffer> {
  const modoRascunho =
    modo === "rascunho";

  const laudoUrl =
    new URL(
      `/avaliacoes/${avaliacaoId}/laudo`,
      baseUrl,
    );

  laudoUrl.searchParams.set(
    "modo",
    modo,
  );

  if (laudoId) laudoUrl.searchParams.set("laudoId", laudoId);
  if (dataEmissao) laudoUrl.searchParams.set("emissaoEm", dataEmissao.toISOString());

  const cookies =
    transformarCookie(
      cookie,
      baseUrl,
    );

  let browser:
    Browser | null =
      null;

  try {
    chromium.setGraphicsMode =
      false;

    const configuracaoNavegador =
      await obterConfiguracaoNavegador();

    browser =
      await puppeteer.launch({
        args:
          configuracaoNavegador.args,

        executablePath:
          configuracaoNavegador.executablePath,

        headless:
          true,

        defaultViewport: {
          width:
            1280,

          height:
            900,

          deviceScaleFactor:
            1,
        },
      });

    /*
     * Repassa a sessão do usuário
     * para o navegador usado
     * na geração do PDF.
     */
    if (
      cookies.length >
      0
    ) {
      await browser.setCookie(
        ...cookies,
      );
    }

    const page =
      await browser.newPage();

    page.setDefaultTimeout(
      30_000,
    );

    page.setDefaultNavigationTimeout(
      30_000,
    );

    /*
     * Abre a mesma página do laudo
     * que existe no Peritus.
     */
    const resposta =
      await page.goto(
        laudoUrl.toString(),
        {
          /*
           * Não aguardamos "networkidle2".
           * O laudo pode manter requisições
           * auxiliares abertas (mapa, imagens,
           * telemetria etc.), atrasando o PDF.
           */
          waitUntil:
            "domcontentloaded",

          timeout:
            30_000,
        },
      );

    if (!resposta) {
      throw new Error(
        "A página do laudo não retornou resposta.",
      );
    }

    if (!resposta.ok()) {
      throw new Error(
        [
          "Não foi possível carregar a página do laudo.",
          `Status HTTP: ${resposta.status()}.`,
        ].join(" "),
      );
    }

    if (new URL(page.url()).pathname !== laudoUrl.pathname) {
      throw new Error("A sessão da geração de PDF expirou ou a página foi redirecionada.");
    }
    await page.waitForSelector("[data-laudo-id]", { timeout: 10_000 });
    if (laudoId) {
      const documento = await page.$eval("[data-laudo-id]", (elemento) => ({
        id: elemento.getAttribute("data-laudo-id"),
        pendente: elemento.getAttribute("data-laudo-pendente"),
      }));
      if (documento.id !== laudoId || (modo === "final" && documento.pendente === "true")) {
        throw new Error("O documento mudou ou passou a ter pendências durante a geração do PDF.");
      }
    }

    await page.waitForSelector(
      "body",
      {
        visible:
          true,

        timeout:
          10_000,
      },
    );

    /*
     * Verifica se existe mapa
     * dentro do laudo.
     */
    const mapas =
      await page.$$(
        "[data-laudo-mapa]",
      );

    const possuiMapa =
      mapas.length >
      0;

    if (possuiMapa) {
      try {
        await page.waitForSelector(
          '[data-laudo-mapa="pronto"]',
          {
            timeout:
              4_000,
          },
        );
      } catch {
        /*
         * O PDF continua mesmo
         * se o mapa não utilizar
         * a sinalização "pronto".
         */
      }
    }

    /*
     * Utiliza o CSS de impressão.
     */
    await page.emulateMediaType(
      "print",
    );

    /*
     * Adiciona os estilos
     * específicos do PDF.
     */
    await page.addStyleTag({
      content:
        criarCssPdf(),
    });

    /*
     * Faz os ajustes necessários
     * no documento antes do PDF.
     */
    await page.addScriptTag({
      content:
        criarScriptPagina(
          modoRascunho,
          pendencias,
        ),
    });

    /*
     * Aguarda fontes e imagens.
     */
    await aguardarImagens(
      page,
    );

    if (modo === "final") {
      const fotosAusentes = await page.evaluate(() => Array.from(document.images).filter((imagem) => {
        const src = imagem.currentSrc || imagem.src;
        const fotoDoLaudo = src.includes("/api/arquivos/fotos/") || src.includes("/uploads/") || src.startsWith("data:image/");
        return fotoDoLaudo && (!imagem.complete || imagem.naturalWidth === 0);
      }).length);
      if (fotosAusentes > 0) throw new Error("Há fotografias indisponíveis. O laudo não será emitido sem carregar suas evidências.");
    }

    /*
     * Força atualização de
     * componentes responsivos,
     * inclusive mapas.
     */
    await page.evaluate(
      () => {
        window.dispatchEvent(
          new Event(
            "resize",
          ),
        );
      },
    );

    /*
     * Pequeno tempo para o layout
     * terminar de estabilizar.
     */
    await new Promise<void>(
      (resolve) => {
        setTimeout(
          resolve,
          possuiMapa
            ? 500
            : 250,
        );
      },
    );

    /*
     * Busca o código da avaliação
     * mostrado no próprio laudo.
     */
    const codigoAvaliacao =
      await page.evaluate(
        () => {
          const texto =
            document.body.innerText;

          const encontrado =
            texto.match(
              /AVL-\d{8}-[A-Z0-9]+/,
            );

          return (
            encontrado?.[0] ??
            "Avaliação"
          );
        },
      );

    /*
     * Identifica se estamos
     * trabalhando com um
     * laudo judicial.
     */
    const ehLaudoJudicial =
      await page.evaluate(
        () => {
          const texto =
            document.body.innerText
              .toLowerCase();

          return (
            texto.includes(
              "ptam judicial",
            ) ||
            texto.includes(
              "avaliação judicial",
            )
          );
        },
      );

    /*
     * Gera o PDF em A4.
     */
    const pdf =
      await page.pdf({
        format:
          "A4",

        printBackground:
          true,

        preferCSSPageSize:
          true,

        displayHeaderFooter:
          true,

        margin: {
          top:
            "18mm",

          right:
            "15mm",

          bottom:
            "18mm",

          left:
            "15mm",
        },

        headerTemplate:
          criarCabecalho(
            codigoAvaliacao,
            modoRascunho,
          ),

        footerTemplate:
          criarRodape(
            modoRascunho,
            ehLaudoJudicial,
          ),
      });

    const pdfComMarca = modoRascunho
      ? await aplicarMarcaDaguaRascunho(Buffer.from(pdf))
      : Buffer.from(pdf);

    return anexarDocumentosImovel(
      pdfComMarca,
      avaliacaoId,
      modoRascunho,
    );
  } catch (error) {
    console.error(
      "Erro ao gerar PDF com Chromium:",
      error,
    );

    throw error;
  } finally {
    if (browser) {
      await browser
        .close()
        .catch(
          () =>
            undefined,
        );
    }
  }
}
