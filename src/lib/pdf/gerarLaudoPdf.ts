import {
  getCloudflareContext,
} from "@opennextjs/cloudflare";

type ModoPdf =
  | "rascunho"
  | "final";

type GerarLaudoPdfParams = {
  avaliacaoId: string;
  baseUrl: string;
  cookie?: string | null;
  modo?: ModoPdf;
  pendencias?: string[];
};

type CookieBrowser = {
  name: string;
  value: string;
  domain: string;
  path: string;
  secure: boolean;
  httpOnly: boolean;
};

type BrowserPdfOptions = {
  url: string;

  cookies?: CookieBrowser[];

  viewport?: {
    width: number;
    height: number;
  };

  emulateMediaType?: string;

  gotoOptions?: {
    waitUntil:
      | "load"
      | "domcontentloaded"
      | "networkidle0"
      | "networkidle2";

    timeout?: number;
  };

  addStyleTag?: Array<{
    content: string;
  }>;

  addScriptTag?: Array<{
    content: string;
  }>;

  waitForTimeout?: number;

  actionTimeout?: number;

  pdfOptions?: {
    format?: "a4";

    printBackground?: boolean;

    preferCSSPageSize?: boolean;

    displayHeaderFooter?: boolean;

    margin?: {
      top?: string;
      right?: string;
      bottom?: string;
      left?: string;
    };

    headerTemplate?: string;
    footerTemplate?: string;
  };
};

type BrowserBinding = {
  quickAction(
    action: "pdf",
    options: BrowserPdfOptions,
  ): Promise<Response>;
};

function obterBrowserBinding():
  BrowserBinding {
  const { env } =
    getCloudflareContext();

  const browser =
    (
      env as unknown as {
        BROWSER?: BrowserBinding;
      }
    ).BROWSER;

  if (!browser) {
    throw new Error(
      "O binding BROWSER da Cloudflare não está disponível.",
    );
  }

  return browser;
}

function transformarCookie(
  cookie: string | null | undefined,
  baseUrl: string,
): CookieBrowser[] {
  if (!cookie) {
    return [];
  }

  const url =
    new URL(baseUrl);

  return cookie
    .split(";")
    .map(
      (item) =>
        item.trim(),
    )
    .filter(Boolean)
    .map((item) => {
      const separador =
        item.indexOf("=");

      if (
        separador <= 0
      ) {
        return null;
      }

      return {
        name:
          item.slice(
            0,
            separador,
          ),

        value:
          item.slice(
            separador + 1,
          ),

        domain:
          url.hostname,

        path:
          "/",

        secure:
          url.protocol ===
          "https:",

        httpOnly:
          true,
      };
    })
    .filter(
      (
        item,
      ): item is CookieBrowser =>
        item !== null,
    );
}

function criarCssPdf(
  modoRascunho: boolean,
) {
  return `
    @media print {
      .laudo-cabecalho,
      .laudo-rodape {
        display: none !important;
      }

      ${
        modoRascunho
          ? `
      body::before {
        content: "RASCUNHO";
        position: fixed;
        top: 42%;
        left: 8%;
        z-index: 99999;

        transform:
          rotate(-32deg);

        font-family:
          Arial,
          Helvetica,
          sans-serif;

        font-size:
          92px;

        font-weight:
          800;

        letter-spacing:
          0.16em;

        color:
          rgba(
            185,
            28,
            28,
            0.10
          );

        pointer-events:
          none;
      }
      `
          : ""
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
      /*
       * Usa o código da avaliação
       * como título do documento.
       *
       * O template do cabeçalho
       * consegue utilizar
       * class="title".
       */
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
        margin:
          0 0 18px 0;

        padding:
          14px 16px;

        border:
          1px solid #fca5a5;

        border-left:
          5px solid #dc2626;

        background:
          #fef2f2;

        color:
          #7f1d1d;

        font-family:
          Arial,
          Helvetica,
          sans-serif;

        font-size:
          12px;

        line-height:
          1.5;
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
          margin:
            8px 0 0 18px;

          padding:
            0;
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

      /*
       * Força componentes,
       * inclusive mapas,
       * a recalcularem o
       * tamanho antes do PDF.
       */
      window.dispatchEvent(
        new Event(
          "resize"
        )
      );
    })();
  `;
}

function criarCabecalho(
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

        letter-spacing:
          0.12em;

        color:
          #18181b;
      ">
        PERITUS
      </span>

      <span>
        <span class="title"></span>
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
) {
  const descricao =
    modoRascunho
      ? "RASCUNHO — Documento sem validade técnica"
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
        ${descricao}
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

export async function gerarLaudoPdf({
  avaliacaoId,
  baseUrl,
  cookie,
  modo = "rascunho",
  pendencias = [],
}: GerarLaudoPdfParams): Promise<Buffer> {
  const browser =
    obterBrowserBinding();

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

  const cookies =
    transformarCookie(
      cookie,
      baseUrl,
    );

  const resposta =
    await browser.quickAction(
      "pdf",
      {
        url:
          laudoUrl.toString(),

        cookies:
          cookies.length > 0
            ? cookies
            : undefined,

        viewport: {
          width: 1280,
          height: 900,
        },

        /*
         * O laudo usa CSS
         * específico de impressão.
         */
        emulateMediaType:
          "print",

        /*
         * O laudo possui conteúdo
         * dinâmico, imagens e mapas.
         */
        gotoOptions: {
          waitUntil:
            "networkidle2",

          timeout:
            60_000,
        },

        /*
         * CSS adicional do PDF,
         * incluindo a marca d'água.
         */
        addStyleTag: [
          {
            content:
              criarCssPdf(
                modoRascunho,
              ),
          },
        ],

        /*
         * Ajustes no DOM antes
         * da captura.
         */
        addScriptTag: [
          {
            content:
              criarScriptPagina(
                modoRascunho,
                pendencias,
              ),
          },
        ],

        /*
         * Dá tempo adicional
         * para mapas, imagens,
         * fontes e resize.
         */
        waitForTimeout:
          1_500,

        actionTimeout:
          120_000,

        pdfOptions: {
          format:
            "a4",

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
              modoRascunho,
            ),

          footerTemplate:
            criarRodape(
              modoRascunho,
            ),
        },
      },
    );

  if (!resposta.ok) {
    const mensagem =
      await resposta
        .text()
        .catch(
          () => "",
        );

    throw new Error(
      [
        "Não foi possível gerar o PDF pelo Browser Run da Cloudflare.",
        `Status: ${resposta.status}.`,
        mensagem
          ? `Resposta: ${mensagem}`
          : "",
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  const pdf =
    await resposta.arrayBuffer();

  return Buffer.from(
    pdf,
  );
}