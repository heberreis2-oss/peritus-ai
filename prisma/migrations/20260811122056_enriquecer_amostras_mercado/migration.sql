-- AlterTable
ALTER TABLE "AmostraMercado" ADD COLUMN     "banheiros" INTEGER,
ADD COLUMN     "dataColeta" TIMESTAMP(3),
ADD COLUMN     "quartos" INTEGER,
ADD COLUMN     "suites" INTEGER,
ADD COLUMN     "vagas" INTEGER;

-- CreateIndex
CREATE INDEX "AmostraMercado_dataColeta_idx" ON "AmostraMercado"("dataColeta");
