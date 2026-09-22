-- AlterTable
ALTER TABLE "CalculoInvolutivo" ADD COLUMN     "areaComercializavel" DECIMAL(12,2),
ADD COLUMN     "pesquisaMercadoId" TEXT,
ADD COLUMN     "valorUnitarioReferencia" DECIMAL(15,2);

-- CreateIndex
CREATE INDEX "CalculoInvolutivo_pesquisaMercadoId_idx" ON "CalculoInvolutivo"("pesquisaMercadoId");
