-- CreateTable
CREATE TABLE "CalculoEvolutivo" (
    "id" TEXT NOT NULL,
    "avaliacaoId" TEXT NOT NULL,
    "valorTerreno" DECIMAL(15,2),
    "areaConstruida" DECIMAL(12,2),
    "custoUnitario" DECIMAL(15,2),
    "fatorDepreciacao" DECIMAL(8,4),
    "valorBenfeitorias" DECIMAL(15,2),
    "fatorComercializacao" DECIMAL(8,4),
    "valorCalculado" DECIMAL(15,2),
    "valorAdotado" DECIMAL(15,2),
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CalculoEvolutivo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CalculoEvolutivo_avaliacaoId_key" ON "CalculoEvolutivo"("avaliacaoId");

-- CreateIndex
CREATE INDEX "CalculoEvolutivo_avaliacaoId_idx" ON "CalculoEvolutivo"("avaliacaoId");

-- AddForeignKey
ALTER TABLE "CalculoEvolutivo" ADD CONSTRAINT "CalculoEvolutivo_avaliacaoId_fkey" FOREIGN KEY ("avaliacaoId") REFERENCES "Avaliacao"("id") ON DELETE CASCADE ON UPDATE CASCADE;
