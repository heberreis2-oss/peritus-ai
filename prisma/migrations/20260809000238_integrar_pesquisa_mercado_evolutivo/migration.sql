-- AlterTable
ALTER TABLE "CalculoEvolutivo" ADD COLUMN     "areaTerrenoAdotada" DECIMAL(12,2),
ADD COLUMN     "pesquisaMercadoId" TEXT,
ADD COLUMN     "valorUnitarioTerreno" DECIMAL(15,2);

-- CreateIndex
CREATE INDEX "CalculoEvolutivo_pesquisaMercadoId_idx" ON "CalculoEvolutivo"("pesquisaMercadoId");
