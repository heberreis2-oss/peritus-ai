This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Verificação de segurança sem build

Execute `node tests/seguranca.test.cjs` para verificar as sessões e as barreiras de
acesso usando dependências simuladas, sem banco de dados ou serviços externos.
Execute `node tests/arquivos.test.cjs` para verificar arquivos privados e emissão.
Execute `node tests/representatividade.test.cjs` para verificar o bloqueio de nova
coleta quando o saneamento excluir mais de 60% das amostras válidas.
Execute `npx tsc --noEmit --incremental false` para conferir os tipos com as
dependências já instaladas.

As páginas privadas validam a sessão antes de consultar os dados. As ações de
formulário e os endpoints também precisam de validação própria; proteger somente
o layout ou conferir a existência do cookie não é suficiente.

Abrir a página inicial ou a lista de avaliações não executa mais a retenção. A
rotina continua disponível somente por chamada explícita ao endpoint POST
`/api/retencao`, protegido por `RETENCAO_CRON_SECRET`. Sem agendador já configurado,
a retenção não ocorre automaticamente. Esta alteração não cria agendamento nem
altera os prazos existentes. Trabalhos concluídos ou com laudos emitidos/preservados
são excluídos da retenção automática.

O comando `npm run build` também executa migrações de banco; não o use como
verificação isolada de tipos. O armazenamento privado de fotos e a preservação de
laudos estão preparados no código; a configuração, os limites e as pendências de
ativação estão em [docs/armazenamento-privado.md](docs/armazenamento-privado.md).
O modelo atual é de escritório compartilhado; não há isolamento entre peritos de
escritórios independentes.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
