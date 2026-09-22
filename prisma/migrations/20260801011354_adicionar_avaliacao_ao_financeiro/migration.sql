-- AlterTable
ALTER TABLE "MovimentacaoFinanceira" ADD COLUMN     "avaliacaoId" TEXT;

-- CreateIndex
CREATE INDEX "MovimentacaoFinanceira_avaliacaoId_idx" ON "MovimentacaoFinanceira"("avaliacaoId");

-- AddForeignKey
ALTER TABLE "MovimentacaoFinanceira" ADD CONSTRAINT "MovimentacaoFinanceira_avaliacaoId_fkey" FOREIGN KEY ("avaliacaoId") REFERENCES "Avaliacao"("id") ON DELETE SET NULL ON UPDATE CASCADE;
