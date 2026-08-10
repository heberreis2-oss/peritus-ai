-- CreateTable
CREATE TABLE "CalculoValorLocativo" (
    "id" TEXT NOT NULL,
    "avaliacaoId" TEXT NOT NULL,
    "pesquisaMercadoId" TEXT,
    "areaAdotada" DECIMAL(12,2),
    "valorUnitarioReferencia" DECIMAL(15,2),
    "valorLocativoCalculado" DECIMAL(15,2),
    "valorAdotado" DECIMAL(15,2),
    "justificativaAreaAdotada" TEXT,
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CalculoValorLocativo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CalculoValorLocativo_avaliacaoId_key" ON "CalculoValorLocativo"("avaliacaoId");

-- CreateIndex
CREATE INDEX "CalculoValorLocativo_avaliacaoId_idx" ON "CalculoValorLocativo"("avaliacaoId");

-- CreateIndex
CREATE INDEX "CalculoValorLocativo_pesquisaMercadoId_idx" ON "CalculoValorLocativo"("pesquisaMercadoId");

-- AddForeignKey
ALTER TABLE "CalculoValorLocativo" ADD CONSTRAINT "CalculoValorLocativo_avaliacaoId_fkey" FOREIGN KEY ("avaliacaoId") REFERENCES "Avaliacao"("id") ON DELETE CASCADE ON UPDATE CASCADE;
