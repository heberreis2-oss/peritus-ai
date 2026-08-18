import { chromium } from "playwright";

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

export async function gerarLaudoPdf({
  avaliacaoId,
  baseUrl,
  cookie,
  modo = "rascunho",
  pendencias = [],
}: GerarLaudoPdfParams): Promise<Buffer> {
  const browser =
    await chromium.launch({
      headless: true,
    });

  try {
    const context =
      await browser.newContext({
        viewport: {
          width: 1280,
          height: 900,
        },
      });

    if (cookie) {
      const cookies = cookie
        .split(";")
        .map(
          (item) =>
            item.trim(),
        )
        .filter(Boolean)
        .map((item) => {
          const separatorIndex =
            item.indexOf("=");

          if (
            separatorIndex === -1
          ) {
            return null;
          }

          return {
            name: item.slice(
              0,
              separatorIndex,
            ),

            value: item.slice(
              separatorIndex + 1,
            ),

            url: baseUrl,
          };
        })
        .filter(
          (
            item,
          ): item is {
            name: string;
            value: string;
            url: string;
          } => item !== null,
        );

      if (
        cookies.length > 0
      ) {
        await context.addCookies(
          cookies,
        );
      }
    }

    const page =
      await context.newPage();

    const laudoUrl =
      new URL(
        `/avaliacoes/${avaliacaoId}/laudo`,
        baseUrl,
      );

    laudoUrl.searchParams.set(
      "modo",
      modo,
    );

    const response =
      await page.goto(
        laudoUrl.toString(),
        {
          waitUntil:
            "domcontentloaded",
          timeout: 60_000,
        },
      );

    if (!response) {
      throw new Error(
        "A página do laudo não retornou resposta.",
      );
    }

    if (!response.ok()) {
      throw new Error(
        `Não foi possível carregar o laudo. Status: ${response.status()}.`,
      );
    }

    await page.waitForLoadState(
      "load",
      {
        timeout: 30_000,
      },
    );

    await page.waitForSelector(
      "body",
      {
        state: "visible",
        timeout: 30_000,
      },
    );

    /*
     * Se a página possuir o mapa do laudo,
     * espera o componente Leaflet sinalizar
     * que terminou o carregamento.
     */
    const possuiMapa =
      (await page
        .locator(
          "[data-laudo-mapa]",
        )
        .count()) > 0;

    if (possuiMapa) {
      await page.waitForSelector(
        '[data-laudo-mapa="pronto"]',
        {
          state: "attached",
          timeout: 15_000,
        },
      );

      /*
       * Pequena espera adicional para garantir
       * que os blocos dos mapas e os tiles já
       * estejam visualmente renderizados.
       */
      await page.waitForTimeout(
        1_000,
      );
    }

    await page.emulateMedia({
      media: "print",
    });

    const modoRascunho =
      modo === "rascunho";

    await page.addStyleTag({
      content: `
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
            transform: rotate(-32deg);
            font-family: Arial, Helvetica, sans-serif;
            font-size: 92px;
            font-weight: 800;
            letter-spacing: 0.16em;
            color: rgba(185, 28, 28, 0.10);
            pointer-events: none;
          }
          `
              : ""
          }
        }
      `,
    });

    if (modoRascunho) {
      await page.evaluate(
        (itensPendentes) => {
          const aviso =
            document.createElement(
              "section",
            );

          aviso.setAttribute(
            "data-pdf-rascunho",
            "true",
          );

          aviso.style.cssText = `
            margin: 0 0 18px 0;
            padding: 14px 16px;
            border: 1px solid #fca5a5;
            border-left: 5px solid #dc2626;
            background: #fef2f2;
            color: #7f1d1d;
            font-family: Arial, Helvetica, sans-serif;
            font-size: 12px;
            line-height: 1.5;
          `;

          const titulo =
            document.createElement(
              "strong",
            );

          titulo.textContent =
            "DOCUMENTO EM RASCUNHO — SEM VALIDADE TÉCNICA";

          aviso.appendChild(
            titulo,
          );

          if (
            itensPendentes.length >
            0
          ) {
            const lista =
              document.createElement(
                "ul",
              );

            lista.style.cssText = `
              margin: 8px 0 0 18px;
              padding: 0;
            `;

            for (
              const item of
              itensPendentes
            ) {
              const li =
                document.createElement(
                  "li",
                );

              li.textContent = item;

              lista.appendChild(li);
            }

            aviso.appendChild(
              lista,
            );
          }

          document.body.prepend(
            aviso,
          );
        },
        pendencias,
      );
    }

    await page.evaluate(
      async () => {
        await document.fonts.ready;

        const imagens =
          Array.from(
            document.images,
          );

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

                    setTimeout(
                      finalizar,
                      10_000,
                    );
                  },
                );
              }
            },
          ),
        );
      },
    );

    /*
     * Após as imagens carregarem, força os mapas
     * Leaflet a recalcularem o tamanho antes do PDF.
     */
    if (possuiMapa) {
      await page.evaluate(
        () => {
          window.dispatchEvent(
            new Event("resize"),
          );
        },
      );

      await page.waitForTimeout(
        800,
      );
    } else {
      await page.waitForTimeout(
        500,
      );
    }

    const codigoAvaliacao =
      await page
        .locator("body")
        .evaluate(() => {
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
        });

    const ehLaudoJudicial =
      (await page
        .locator("body")
        .innerText())
        .includes("PTAM Judicial");

    const rodapeEsquerdo =
      modoRascunho
        ? "RASCUNHO — Documento sem validade técnica"
        : ehLaudoJudicial
          ? "Parecer Técnico de Avaliação Mercadológica — Judicial"
          : "Parecer Técnico de Avaliação Mercadológica";

    const pdf =
      await page.pdf({
        format: "A4",
        printBackground: true,
        preferCSSPageSize: true,
        displayHeaderFooter: true,

        margin: {
          top: "18mm",
          right: "15mm",
          bottom: "18mm",
          left: "15mm",
        },

        headerTemplate: `
          <div style="
            width: 100%;
            margin: 0 15mm;
            padding-bottom: 3px;
            border-bottom: 1px solid #d4d4d8;
            font-family: Arial, Helvetica, sans-serif;
            font-size: 8px;
            color: #52525b;
            display: flex;
            justify-content: space-between;
            align-items: center;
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
        `,

        footerTemplate: `
          <div style="
            width: 100%;
            margin: 0 15mm;
            padding-top: 3px;
            border-top: 1px solid #d4d4d8;
            font-family: Arial, Helvetica, sans-serif;
            font-size: 8px;
            color: ${
              modoRascunho
                ? "#b91c1c"
                : "#71717a"
            };
            display: flex;
            justify-content: space-between;
            align-items: center;
          ">
            <span>
              ${escaparHtml(
                rodapeEsquerdo,
              )}
            </span>

            <span>
              Página
              <span class="pageNumber"></span>
              de
              <span class="totalPages"></span>
            </span>
          </div>
        `,
      });

    await context.close();

    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}