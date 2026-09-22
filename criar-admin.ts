import {
  randomBytes,
  scrypt as scryptCallback,
} from "node:crypto";

import { promisify } from "node:util";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "./src/generated/prisma/client";

const scrypt = promisify(
  scryptCallback,
);

const connectionString =
  process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL não está definida.",
  );
}

const adapter = new PrismaPg({
  connectionString,
});

const prisma = new PrismaClient({
  adapter,
});

async function gerarHashSenha(
  senha: string,
): Promise<string> {
  const senhaTratada =
    senha.trim();

  if (senhaTratada.length < 8) {
    throw new Error(
      "A senha precisa ter pelo menos 8 caracteres.",
    );
  }

  const salt = randomBytes(16).toString(
    "hex",
  );

  const hash = (await scrypt(
    senhaTratada,
    salt,
    64,
  )) as Buffer;

  return `${salt}:${hash.toString(
    "hex",
  )}`;
}

async function main() {
  const nome = process.argv[2];

  const email = process.argv[3]
    ?.trim()
    .toLowerCase();

  const senha = process.argv[4];

  if (!nome || !email || !senha) {
    console.log(
      'Uso: npx tsx --env-file=.env criar-admin.ts "Nome" "email@exemplo.com" "Senha"',
    );

    process.exit(1);
  }

  const senhaHash =
    await gerarHashSenha(senha);

  const usuarioExistente =
    await prisma.usuario.findUnique({
      where: {
        email,
      },
    });

  if (usuarioExistente) {
    await prisma.usuario.update({
      where: {
        id: usuarioExistente.id,
      },
      data: {
        nome,
        senhaHash,
        ativo: true,
      },
    });

    console.log(
      `Usuário atualizado: ${email}`,
    );

    return;
  }

  await prisma.usuario.create({
    data: {
      nome,
      email,
      senhaHash,
      ativo: true,
    },
  });

  console.log(
    `Usuário criado: ${email}`,
  );
}

main()
  .catch((erro) => {
    console.error(erro);

    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });