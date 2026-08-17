import { createHash } from "node:crypto";

import {
  NextRequest,
  NextResponse,
} from "next/server";

import { prisma } from "@/lib/prisma";

const NOME_COOKIE_SESSAO =
  "peritus_session";

function gerarHashToken(
  token: string,
) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

function redirecionarParaLogin(
  request: NextRequest,
) {
  const resposta =
    NextResponse.redirect(
      new URL(
        "/login",
        request.url,
      ),
    );

  resposta.cookies.delete(
    NOME_COOKIE_SESSAO,
  );

  return resposta;
}

export async function proxy(
  request: NextRequest,
) {
  const { pathname } =
    request.nextUrl;

  const estaNoLogin =
    pathname === "/login";

  if (estaNoLogin) {
    return NextResponse.next();
  }

  const token =
    request.cookies.get(
      NOME_COOKIE_SESSAO,
    )?.value;

  if (!token) {
    return redirecionarParaLogin(
      request,
    );
  }

  const tokenHash =
    gerarHashToken(token);

  const sessao =
    await prisma.sessao.findUnique({
      where: {
        tokenHash,
      },

      select: {
        id: true,
        expiraEm: true,

        usuario: {
          select: {
            id: true,
            ativo: true,
          },
        },
      },
    });

  if (!sessao) {
    return redirecionarParaLogin(
      request,
    );
  }

  if (
    sessao.expiraEm <= new Date()
  ) {
    await prisma.sessao.delete({
      where: {
        id: sessao.id,
      },
    });

    return redirecionarParaLogin(
      request,
    );
  }

  if (!sessao.usuario.ativo) {
    await prisma.sessao.deleteMany({
      where: {
        usuarioId:
          sessao.usuario.id,
      },
    });

    return redirecionarParaLogin(
      request,
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\..*).*)",
  ],
};