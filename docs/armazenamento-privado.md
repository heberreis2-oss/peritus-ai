# Fotos privadas e preservação de laudos

Esta etapa foi preparada no código. Não cria buckets automaticamente durante um
upload, não executa migrações de tabelas, não publica no Netlify e não transfere
arquivos antigos sem uma etapa própria.

## Configuração segura necessária

No ambiente de execução do servidor, cadastrar:

- `SUPABASE_URL=https://siwpjculgcvtngiqllxh.supabase.co`
- `SUPABASE_SECRET_KEY`: chave secreta do projeto, cadastrada pelo gerenciador de
  segredos. A alternativa legada é `SUPABASE_SERVICE_ROLE_KEY`.
- `APP_URL=https://peritus-ai.netlify.app` (ou a origem do ambiente de teste).

Nunca usar `NEXT_PUBLIC_` para a chave de servidor, colocar a chave em arquivos
versionados, enviá-la pelo chat ou incluí-la em argumentos de comandos.

O Peritus usa sessões próprias e Prisma; os logins existentes não são sessões do
Supabase Auth. Por isso o servidor valida a sessão do Peritus antes de acessar o
Storage. Não foram criadas políticas públicas de upload ou download.

## Criar e conferir os buckets

Com as variáveis cadastradas em ambiente seguro e Node.js 20 ou mais recente:

```sh
node scripts/configurar-storage.mjs --check
node scripts/configurar-storage.mjs --create
node scripts/configurar-storage.mjs --check
```

`--check` é somente leitura. `--create` cria apenas buckets ausentes. O script não
sobrescreve a configuração de um bucket existente; uma divergência interrompe a
execução para revisão. Ele usa a API do Storage, sem escrever nas tabelas internas.

| Bucket | Acesso | Limite por arquivo | Tipos |
| --- | --- | --- | --- |
| peritus-fotos | Privado | 10 MiB | image/jpeg, image/png, image/webp |
| peritus-laudos | Privado | 25 MiB | application/pdf, application/json |

A criação e os testes reais dependem da chave cadastrada com segurança. A
integração de consulta ao Supabase não fornece essa credencial do Storage.

## Novas fotos

Os uploads dos imóveis, vistorias, ambientes e patologias passam pelo Storage.
As imagens são decodificadas e conferidas contra o MIME informado, mas seus bytes
originais são preservados, incluindo metadados. O caminho contém SHA-256, validado
nos downloads. A cópia não é redimensionada ou reencodificada, pois pode constituir
evidência pericial. Os metadados permanecem sujeitos ao mesmo acesso privado da
fotografia. A normalização para miniaturas é uma melhoria separada.

O banco guarda a referência `/api/arquivos/fotos/...`. O endpoint verifica sessão
válida e a existência do vínculo com FotoImovel ou FotoVistoria antes de baixar.
Respostas privadas não são armazenadas em cache compartilhado.
Se a gravação no banco falhar, o upload correspondente é removido quando possível.
Se a limpeza falhar, o objeto órfão fica inacessível pelo endpoint e deve ser
reconciliado administrativamente; não há varredura automática de objetos órfãos.

Fotos antigas em data URI ou `/uploads/` continuam legíveis. Isso NÃO transforma
arquivos estáticos antigos em privados. Antes de publicar, inventariar, copiar e
conferir esses arquivos no novo armazenamento, trocar suas referências e somente
depois retirar as cópias públicas. Nada foi excluído ou migrado em produção.

## Emissão de laudo

1. Validar a sessão e as pendências.
2. Gerar o PDF da versão selecionada, com a data da emissão.
3. Preservar PDF e registro JSON com autor, identificação, data e SHA-256.
4. Só então concluir o laudo e guardar a referência do PDF na mesma transação.

A referência contém SHA-256. Os downloads verificam o conteúdo e nunca regeneram
o documento oficial com os dados atuais. A tela de laudo emitido também encaminha
para a cópia preservada. O editor não pode alterar laudos emitidos ou cancelados,
concluir pelo seletor de status nem trocar manualmente a referência do PDF.
Correções devem criar um novo laudo, com identificação própria, para a mesma
avaliação; o PDF anterior continua disponível pelo seu registro de laudo.

A emissão é idempotente para versões já preservadas. Alteração concorrente do
registro impede sua conclusão. Emissão e exclusão definitiva usam o mesmo bloqueio
da avaliação na transação para não perder um PDF recém-emitido. A renderização do
PDF ocorre antes desse bloqueio: não constitui um snapshot transacional de todas
as tabelas. O documento preservado é o PDF efetivamente renderizado.

Laudos concluídos antes desta funcionalidade não são reconstruídos retroativamente
como se fossem o original: o download final retorna indicação de ausência de
arquivo preservado. Importar um PDF original existente ou emitir nova versão exige
tratamento explícito. Cancelar um laudo preserva seu arquivo e impede reemissão.

A rotina de retenção pula trabalhos concluídos ou com laudo emitido/preservado.
A exclusão definitiva recusa avaliações com laudo emitido/preservado. Nenhum PDF
preservado é apagado pelo código de limpeza de fotografias.

Isso é preservação pelo aplicativo, com detecção de alteração pelo hash. Não é
armazenamento WORM, assinatura digital, certificação, backup independente ou prova
jurídica de cadeia de custódia. Administradores com credenciais privilegiadas do
Storage continuam capazes de alterar objetos. Planejar backup e restauração antes
de tratar o novo bucket como único acervo.

## Verificações sem build

```sh
node tests/seguranca.test.cjs
node tests/arquivos.test.cjs
node_modules/.bin/tsc --noEmit --incremental false
```

Os testes de código simulam dependências; não acessam banco nem serviços externos.
Após configurar as credenciais, ainda é necessário testar no ambiente de
homologação: upload real, visualização autenticada, recusa sem sessão, emissão e
novo download com o mesmo SHA-256 após alterar dados da avaliação. Sem essa etapa,
a integração real não está validada. Não executar `npm run build` para checar tipos:
o comando atual também roda migrações do banco.
