-- CreateEnum
CREATE TYPE "TipoPessoa" AS ENUM ('FISICA', 'JURIDICA');

-- CreateEnum
CREATE TYPE "StatusCadastro" AS ENUM ('ATIVO', 'INATIVO');

-- CreateEnum
CREATE TYPE "TipoImovel" AS ENUM ('APARTAMENTO', 'CASA', 'TERRENO', 'SALA_COMERCIAL', 'LOJA', 'GALPAO', 'PREDIO', 'RURAL', 'OUTRO');

-- CreateEnum
CREATE TYPE "FinalidadeAvaliacao" AS ENUM ('COMPRA_VENDA', 'LOCACAO', 'FINANCIAMENTO', 'GARANTIA', 'JUDICIAL', 'INVENTARIO', 'DESAPROPRIACAO', 'OUTRA');

-- CreateEnum
CREATE TYPE "StatusAvaliacao" AS ENUM ('RASCUNHO', 'EM_ANDAMENTO', 'EM_REVISAO', 'CONCLUIDA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "StatusPesquisa" AS ENUM ('RASCUNHO', 'EM_ANDAMENTO', 'CONCLUIDA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "StatusLaudo" AS ENUM ('RASCUNHO', 'EM_ELABORACAO', 'REVISAO', 'CONCLUIDO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "TipoMovimentacao" AS ENUM ('RECEITA', 'DESPESA');

-- CreateEnum
CREATE TYPE "StatusFinanceiro" AS ENUM ('PENDENTE', 'PAGO', 'ATRASADO', 'CANCELADO');

-- CreateTable
CREATE TABLE "Cliente" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "tipoPessoa" "TipoPessoa" NOT NULL DEFAULT 'FISICA',
    "nome" TEXT NOT NULL,
    "cpfCnpj" TEXT,
    "email" TEXT,
    "telefone" TEXT,
    "celular" TEXT,
    "cep" TEXT,
    "logradouro" TEXT,
    "numero" TEXT,
    "complemento" TEXT,
    "bairro" TEXT,
    "cidade" TEXT,
    "estado" TEXT,
    "observacoes" TEXT,
    "status" "StatusCadastro" NOT NULL DEFAULT 'ATIVO',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cliente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Imovel" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "clienteId" TEXT,
    "titulo" TEXT NOT NULL,
    "tipo" "TipoImovel" NOT NULL,
    "finalidade" TEXT,
    "cep" TEXT,
    "logradouro" TEXT,
    "numero" TEXT,
    "complemento" TEXT,
    "bairro" TEXT,
    "cidade" TEXT,
    "estado" TEXT,
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "areaTerreno" DECIMAL(12,2),
    "areaConstruida" DECIMAL(12,2),
    "areaPrivativa" DECIMAL(12,2),
    "quartos" INTEGER,
    "suites" INTEGER,
    "banheiros" INTEGER,
    "vagas" INTEGER,
    "anoConstrucao" INTEGER,
    "padraoConstrutivo" TEXT,
    "conservacao" TEXT,
    "descricao" TEXT,
    "observacoes" TEXT,
    "status" "StatusCadastro" NOT NULL DEFAULT 'ATIVO',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Imovel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Avaliacao" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "clienteId" TEXT,
    "imovelId" TEXT,
    "titulo" TEXT NOT NULL,
    "finalidade" "FinalidadeAvaliacao" NOT NULL,
    "dataVistoria" TIMESTAMP(3),
    "dataReferencia" TIMESTAMP(3),
    "valorAvaliado" DECIMAL(15,2),
    "valorMetroQuadrado" DECIMAL(15,2),
    "metodoAvaliacao" TEXT,
    "grauFundamentacao" TEXT,
    "grauPrecisao" TEXT,
    "responsavelTecnico" TEXT,
    "registroProfissional" TEXT,
    "observacoes" TEXT,
    "status" "StatusAvaliacao" NOT NULL DEFAULT 'RASCUNHO',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Avaliacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PesquisaMercado" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "avaliacaoId" TEXT,
    "titulo" TEXT NOT NULL,
    "finalidade" "FinalidadeAvaliacao",
    "cidade" TEXT,
    "estado" TEXT,
    "bairroRegiao" TEXT,
    "tipologia" "TipoImovel",
    "areaMinima" DECIMAL(12,2),
    "areaMaxima" DECIMAL(12,2),
    "valorMinimo" DECIMAL(15,2),
    "valorMaximo" DECIMAL(15,2),
    "quantidadeAmostras" INTEGER,
    "dataPesquisa" TIMESTAMP(3),
    "observacoes" TEXT,
    "status" "StatusPesquisa" NOT NULL DEFAULT 'RASCUNHO',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PesquisaMercado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AmostraMercado" (
    "id" TEXT NOT NULL,
    "pesquisaId" TEXT NOT NULL,
    "fonte" TEXT,
    "endereco" TEXT,
    "bairro" TEXT,
    "cidade" TEXT,
    "estado" TEXT,
    "tipoImovel" "TipoImovel",
    "area" DECIMAL(12,2),
    "valorOferta" DECIMAL(15,2),
    "valorMetroQuadrado" DECIMAL(15,2),
    "fatorOferta" DECIMAL(8,4),
    "valorHomogeneizado" DECIMAL(15,2),
    "link" TEXT,
    "telefoneContato" TEXT,
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AmostraMercado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Laudo" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "clienteId" TEXT,
    "imovelId" TEXT,
    "avaliacaoId" TEXT,
    "titulo" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "finalidade" "FinalidadeAvaliacao",
    "dataEmissao" TIMESTAMP(3),
    "valorAvaliado" DECIMAL(15,2),
    "metodoAvaliacao" TEXT,
    "grauFundamentacao" TEXT,
    "responsavelTecnico" TEXT,
    "registroProfissional" TEXT,
    "descricaoImovel" TEXT,
    "conclusao" TEXT,
    "observacoes" TEXT,
    "arquivoUrl" TEXT,
    "status" "StatusLaudo" NOT NULL DEFAULT 'RASCUNHO',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Laudo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MovimentacaoFinanceira" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "clienteId" TEXT,
    "tipo" "TipoMovimentacao" NOT NULL,
    "descricao" TEXT NOT NULL,
    "categoria" TEXT,
    "valor" DECIMAL(15,2) NOT NULL,
    "dataVencimento" TIMESTAMP(3) NOT NULL,
    "dataPagamento" TIMESTAMP(3),
    "clienteFornecedor" TEXT,
    "formaPagamento" TEXT,
    "numeroDocumento" TEXT,
    "centroCusto" TEXT,
    "observacoes" TEXT,
    "status" "StatusFinanceiro" NOT NULL DEFAULT 'PENDENTE',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MovimentacaoFinanceira_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Cliente_codigo_key" ON "Cliente"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Cliente_cpfCnpj_key" ON "Cliente"("cpfCnpj");

-- CreateIndex
CREATE INDEX "Cliente_nome_idx" ON "Cliente"("nome");

-- CreateIndex
CREATE INDEX "Cliente_cidade_idx" ON "Cliente"("cidade");

-- CreateIndex
CREATE UNIQUE INDEX "Imovel_codigo_key" ON "Imovel"("codigo");

-- CreateIndex
CREATE INDEX "Imovel_clienteId_idx" ON "Imovel"("clienteId");

-- CreateIndex
CREATE INDEX "Imovel_cidade_bairro_idx" ON "Imovel"("cidade", "bairro");

-- CreateIndex
CREATE INDEX "Imovel_tipo_idx" ON "Imovel"("tipo");

-- CreateIndex
CREATE UNIQUE INDEX "Avaliacao_codigo_key" ON "Avaliacao"("codigo");

-- CreateIndex
CREATE INDEX "Avaliacao_clienteId_idx" ON "Avaliacao"("clienteId");

-- CreateIndex
CREATE INDEX "Avaliacao_imovelId_idx" ON "Avaliacao"("imovelId");

-- CreateIndex
CREATE INDEX "Avaliacao_status_idx" ON "Avaliacao"("status");

-- CreateIndex
CREATE UNIQUE INDEX "PesquisaMercado_codigo_key" ON "PesquisaMercado"("codigo");

-- CreateIndex
CREATE INDEX "PesquisaMercado_avaliacaoId_idx" ON "PesquisaMercado"("avaliacaoId");

-- CreateIndex
CREATE INDEX "PesquisaMercado_cidade_bairroRegiao_idx" ON "PesquisaMercado"("cidade", "bairroRegiao");

-- CreateIndex
CREATE INDEX "PesquisaMercado_status_idx" ON "PesquisaMercado"("status");

-- CreateIndex
CREATE INDEX "AmostraMercado_pesquisaId_idx" ON "AmostraMercado"("pesquisaId");

-- CreateIndex
CREATE INDEX "AmostraMercado_cidade_bairro_idx" ON "AmostraMercado"("cidade", "bairro");

-- CreateIndex
CREATE UNIQUE INDEX "Laudo_codigo_key" ON "Laudo"("codigo");

-- CreateIndex
CREATE INDEX "Laudo_clienteId_idx" ON "Laudo"("clienteId");

-- CreateIndex
CREATE INDEX "Laudo_imovelId_idx" ON "Laudo"("imovelId");

-- CreateIndex
CREATE INDEX "Laudo_avaliacaoId_idx" ON "Laudo"("avaliacaoId");

-- CreateIndex
CREATE INDEX "Laudo_status_idx" ON "Laudo"("status");

-- CreateIndex
CREATE UNIQUE INDEX "MovimentacaoFinanceira_codigo_key" ON "MovimentacaoFinanceira"("codigo");

-- CreateIndex
CREATE INDEX "MovimentacaoFinanceira_clienteId_idx" ON "MovimentacaoFinanceira"("clienteId");

-- CreateIndex
CREATE INDEX "MovimentacaoFinanceira_tipo_idx" ON "MovimentacaoFinanceira"("tipo");

-- CreateIndex
CREATE INDEX "MovimentacaoFinanceira_status_idx" ON "MovimentacaoFinanceira"("status");

-- CreateIndex
CREATE INDEX "MovimentacaoFinanceira_dataVencimento_idx" ON "MovimentacaoFinanceira"("dataVencimento");

-- AddForeignKey
ALTER TABLE "Imovel" ADD CONSTRAINT "Imovel_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Avaliacao" ADD CONSTRAINT "Avaliacao_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Avaliacao" ADD CONSTRAINT "Avaliacao_imovelId_fkey" FOREIGN KEY ("imovelId") REFERENCES "Imovel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PesquisaMercado" ADD CONSTRAINT "PesquisaMercado_avaliacaoId_fkey" FOREIGN KEY ("avaliacaoId") REFERENCES "Avaliacao"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AmostraMercado" ADD CONSTRAINT "AmostraMercado_pesquisaId_fkey" FOREIGN KEY ("pesquisaId") REFERENCES "PesquisaMercado"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Laudo" ADD CONSTRAINT "Laudo_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Laudo" ADD CONSTRAINT "Laudo_imovelId_fkey" FOREIGN KEY ("imovelId") REFERENCES "Imovel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Laudo" ADD CONSTRAINT "Laudo_avaliacaoId_fkey" FOREIGN KEY ("avaliacaoId") REFERENCES "Avaliacao"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimentacaoFinanceira" ADD CONSTRAINT "MovimentacaoFinanceira_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;
