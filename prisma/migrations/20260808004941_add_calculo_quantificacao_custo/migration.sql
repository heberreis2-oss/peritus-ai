-- CreateTable
CREATE TABLE "CalculoQuantificacaoCusto" (
    "id" TEXT NOT NULL,
    "avaliacaoId" TEXT NOT NULL,
    "areaConstruida" DECIMAL(12,2),
    "custoUnitario" DECIMAL(15,2),
    "custoReproducao" DECIMAL(15,2),
    "fatorDepreciacao" DECIMAL(8,4),
    "valorCalculado" DECIMAL(15,2),
    "valorAdotado" DECIMAL(15,2),
    "fonteCusto" TEXT,
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CalculoQuantificacaoCusto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CalculoQuantificacaoCusto_avaliacaoId_key" ON "CalculoQuantificacaoCusto"("avaliacaoId");

-- CreateIndex
CREATE INDEX "CalculoQuantificacaoCusto_avaliacaoId_idx" ON "CalculoQuantificacaoCusto"("avaliacaoId");

-- AddForeignKey
ALTER TABLE "CalculoQuantificacaoCusto" ADD CONSTRAINT "CalculoQuantificacaoCusto_avaliacaoId_fkey" FOREIGN KEY ("avaliacaoId") REFERENCES "Avaliacao"("id") ON DELETE CASCADE ON UPDATE CASCADE;
