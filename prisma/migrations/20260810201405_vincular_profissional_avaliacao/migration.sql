-- AlterTable
ALTER TABLE "Avaliacao" ADD COLUMN     "profissionalId" TEXT;

-- CreateIndex
CREATE INDEX "Avaliacao_profissionalId_idx" ON "Avaliacao"("profissionalId");

-- AddForeignKey
ALTER TABLE "Avaliacao" ADD CONSTRAINT "Avaliacao_profissionalId_fkey" FOREIGN KEY ("profissionalId") REFERENCES "Profissional"("id") ON DELETE SET NULL ON UPDATE CASCADE;
