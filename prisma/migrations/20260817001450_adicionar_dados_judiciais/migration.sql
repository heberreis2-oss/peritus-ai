-- CreateTable
CREATE TABLE "DadosJudiciais" (
    "id" TEXT NOT NULL,
    "avaliacaoId" TEXT NOT NULL,
    "numeroProcesso" TEXT,
    "tribunal" TEXT,
    "comarca" TEXT,
    "vara" TEXT,
    "autorRequerente" TEXT,
    "reuRequerido" TEXT,
    "magistrado" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DadosJudiciais_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DadosJudiciais_avaliacaoId_key" ON "DadosJudiciais"("avaliacaoId");

-- CreateIndex
CREATE INDEX "DadosJudiciais_numeroProcesso_idx" ON "DadosJudiciais"("numeroProcesso");

-- CreateIndex
CREATE INDEX "DadosJudiciais_tribunal_idx" ON "DadosJudiciais"("tribunal");

-- CreateIndex
CREATE INDEX "DadosJudiciais_comarca_idx" ON "DadosJudiciais"("comarca");

-- CreateIndex
CREATE INDEX "DadosJudiciais_vara_idx" ON "DadosJudiciais"("vara");

-- AddForeignKey
ALTER TABLE "DadosJudiciais" ADD CONSTRAINT "DadosJudiciais_avaliacaoId_fkey" FOREIGN KEY ("avaliacaoId") REFERENCES "Avaliacao"("id") ON DELETE CASCADE ON UPDATE CASCADE;
