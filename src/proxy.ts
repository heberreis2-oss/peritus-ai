import {
  NextRequest,
  NextResponse,
} from "next/server";

const NOME_COOKIE_SESSAO =
  "peritus_session";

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

export function proxy(
  request: NextRequest,
) {
  const { pathname } =
    request.nextUrl;

  /*
   * A tela de login precisa permanecer
   * pública.
   */
  if (pathname === "/login") {
    return NextResponse.next();
  }

  // Os endpoints validam a própria sessão e retornam 401 em JSON.
  // A rotina de retenção usa seu Bearer token, sem depender de cookie.
  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  /*
   * O proxy faz somente a verificação
   * inicial/otimista da existência do cookie.
   *
   * A validação real da sessão continua
   * sendo feita no servidor pelo
   * src/lib/auth.ts, que verifica:
   *
   * - hash do token;
   * - existência da sessão;
   * - expiração;
   * - usuário ativo;
   * - persistência no banco.
   */
  const token =
    request.cookies.get(
      NOME_COOKIE_SESSAO,
    )?.value;

  if (!token) {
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
