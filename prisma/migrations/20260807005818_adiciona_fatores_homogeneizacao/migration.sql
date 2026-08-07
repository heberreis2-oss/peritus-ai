-- CreateTable
CREATE TABLE "FatorHomogeneizacao" (
    "id" TEXT NOT NULL,
    "amostraId" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "valor" DECIMAL(8,4) NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FatorHomogeneizacao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FatorHomogeneizacao_amostraId_idx" ON "FatorHomogeneizacao"("amostraId");

-- CreateIndex
CREATE INDEX "FatorHomogeneizacao_amostraId_ordem_idx" ON "FatorHomogeneizacao"("amostraId", "ordem");

-- CreateIndex
CREATE UNIQUE INDEX "FatorHomogeneizacao_amostraId_codigo_key" ON "FatorHomogeneizacao"("amostraId", "codigo");

-- AddForeignKey
ALTER TABLE "FatorHomogeneizacao" ADD CONSTRAINT "FatorHomogeneizacao_amostraId_fkey" FOREIGN KEY ("amostraId") REFERENCES "AmostraMercado"("id") ON DELETE CASCADE ON UPDATE CASCADE;
