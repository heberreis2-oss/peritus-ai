import {
    createHash,
    randomBytes,
    scrypt as scryptCallback,
    timingSafeEqual,
  } from "node:crypto";
  
  import { promisify } from "node:util";
  
  import { cookies } from "next/headers";
  
  import { prisma } from "@/lib/prisma";
  
  const scrypt = promisify(
    scryptCallback,
  );
  
  const NOME_COOKIE_SESSAO =
    "peritus_session";
  
  const DURACAO_SESSAO_DIAS = 30;
  
  const TAMANHO_SALT = 16;
  const TAMANHO_HASH = 64;
  
  function gerarHashToken(
    token: string,
  ) {
    return createHash("sha256")
      .update(token)
      .digest("hex");
  }
  
  function calcularExpiracaoSessao() {
    const data = new Date();
  
    data.setDate(
      data.getDate() +
        DURACAO_SESSAO_DIAS,
    );
  
    return data;
  }
  
  export async function gerarHashSenha(
    senha: string,
  ): Promise<string> {
    const senhaTratada =
      senha.trim();
  
    if (
      senhaTratada.length < 8
    ) {
      throw new Error(
        "A senha deve possuir pelo menos 8 caracteres.",
      );
    }
  
    const salt = randomBytes(
      TAMANHO_SALT,
    ).toString("hex");
  
    const hash = (await scrypt(
      senhaTratada,
      salt,
      TAMANHO_HASH,
    )) as Buffer;
  
    return `${salt}:${hash.toString(
      "hex",
    )}`;
  }
  
  export async function verificarSenha(
    senha: string,
    senhaHash: string,
  ): Promise<boolean> {
    try {
      const [
        salt,
        hashSalvoHex,
      ] = senhaHash.split(":");
  
      if (
        !salt ||
        !hashSalvoHex
      ) {
        return false;
      }
  
      const hashSalvo =
        Buffer.from(
          hashSalvoHex,
          "hex",
        );
  
      if (
        hashSalvo.length !==
        TAMANHO_HASH
      ) {
        return false;
      }
  
      const hashInformado =
        (await scrypt(
          senha.trim(),
          salt,
          TAMANHO_HASH,
        )) as Buffer;
  
      if (
        hashInformado.length !==
        hashSalvo.length
      ) {
        return false;
      }
  
      return timingSafeEqual(
        hashInformado,
        hashSalvo,
      );
    } catch {
      return false;
    }
  }
  
  export async function criarSessao(
    usuarioId: string,
  ): Promise<void> {
    const cookieStore =
      await cookies();
  
    const token =
      randomBytes(32).toString(
        "hex",
      );
  
    const tokenHash =
      gerarHashToken(token);
  
    const expiraEm =
      calcularExpiracaoSessao();
  
    await prisma.$transaction([
      prisma.sessao.deleteMany({
        where: {
          usuarioId,
          expiraEm: {
            lt: new Date(),
          },
        },
      }),
  
      prisma.sessao.create({
        data: {
          usuarioId,
          tokenHash,
          expiraEm,
        },
      }),
    ]);
  
    cookieStore.set(
      NOME_COOKIE_SESSAO,
      token,
      {
        httpOnly: true,
        secure:
          process.env.NODE_ENV ===
          "production",
        sameSite: "lax",
        path: "/",
        expires: expiraEm,
      },
    );
  }
  
  export async function obterUsuarioSessao() {
    const cookieStore =
      await cookies();
  
    const token =
      cookieStore.get(
        NOME_COOKIE_SESSAO,
      )?.value;
  
    if (!token) {
      return null;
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
              nome: true,
              email: true,
              ativo: true,
            },
          },
        },
      });
  
    if (!sessao) {
      cookieStore.delete(
        NOME_COOKIE_SESSAO,
      );
  
      return null;
    }
  
    if (
      sessao.expiraEm <=
      new Date()
    ) {
      await prisma.sessao.delete({
        where: {
          id: sessao.id,
        },
      });
  
      cookieStore.delete(
        NOME_COOKIE_SESSAO,
      );
  
      return null;
    }
  
    if (
      !sessao.usuario.ativo
    ) {
      await prisma.sessao.deleteMany({
        where: {
          usuarioId:
            sessao.usuario.id,
        },
      });
  
      cookieStore.delete(
        NOME_COOKIE_SESSAO,
      );
  
      return null;
    }
  
    return {
      id: sessao.usuario.id,
      nome: sessao.usuario.nome,
      email: sessao.usuario.email,
    };
  }
  
  export async function encerrarSessao(): Promise<void> {
    const cookieStore =
      await cookies();
  
    const token =
      cookieStore.get(
        NOME_COOKIE_SESSAO,
      )?.value;
  
    if (token) {
      const tokenHash =
        gerarHashToken(token);
  
      await prisma.sessao.deleteMany({
        where: {
          tokenHash,
        },
      });
    }
  
    cookieStore.delete(
      NOME_COOKIE_SESSAO,
    );
  }
  
  export async function encerrarTodasSessoes(
    usuarioId: string,
  ): Promise<void> {
    await prisma.sessao.deleteMany({
      where: {
        usuarioId,
      },
    });
  
    const cookieStore =
      await cookies();
  
    cookieStore.delete(
      NOME_COOKIE_SESSAO,
    );
  }