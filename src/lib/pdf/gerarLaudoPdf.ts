import { chromium } from "playwright";

type GerarLaudoPdfParams = {
  avaliacaoId: string;
  baseUrl: string;
  cookie?: string | null;
};

export async function gerarLaudoPdf({
  avaliacaoId,
  baseUrl,
  cookie,
}: GerarLaudoPdfParams): Promise<Buffer> {
  const browser = await chromium.launch({
    headless: true,
  });

  try {
    const context = await browser.newContext({
      viewport: {
        width: 1280,
        height: 900,
      },
    });

    if (cookie) {
      const cookies = cookie
        .split(";")
        .map((item) => item.trim())
        .filter(Boolean)
        .map((item) => {
          const separatorIndex = item.indexOf("=");

          if (separatorIndex === -1) {
            return null;
          }

          return {
            name: item.slice(0, separatorIndex),
            value: item.slice(separatorIndex + 1),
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

      if (cookies.length > 0) {
        await context.addCookies(cookies);
      }
    }

    const page = await context.newPage();

    const laudoUrl = new URL(
      `/avaliacoes/${avaliacaoId}/laudo`,
      baseUrl,
    ).toString();

    const response = await page.goto(laudoUrl, {
      waitUntil: "networkidle",
      timeout: 60_000,
    });

    if (!response) {
      throw new Error("A página do laudo não retornou resposta.");
    }

    if (!response.ok()) {
      throw new Error(
        `Não foi possível carregar o laudo. Status: ${response.status()}.`,
      );
    }

    await page.emulateMedia({
      media: "print",
    });

    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: true,
      margin: {
        top: "20mm",
        right: "18mm",
        bottom: "20mm",
        left: "18mm",
      },
      headerTemplate: `
        <div style="
          width: 100%;
          padding: 0 18mm;
          font-size: 8px;
          color: #666;
          font-family: Arial, Helvetica, sans-serif;
          display: flex;
          justify-content: space-between;
          align-items: center;
        ">
          <span>PERITUS — Laudo de Avaliação</span>
        </div>
      `,
      footerTemplate: `
        <div style="
          width: 100%;
          padding: 0 18mm;
          font-size: 8px;
          color: #666;
          font-family: Arial, Helvetica, sans-serif;
          display: flex;
          justify-content: space-between;
          align-items: center;
        ">
          <span>Documento gerado pelo PERITUS</span>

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