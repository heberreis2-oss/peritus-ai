-- CreateTable
CREATE TABLE "FotoImovel" (
    "id" TEXT NOT NULL,
    "imovelId" TEXT NOT NULL,
    "nomeArquivo" TEXT NOT NULL,
    "caminho" TEXT NOT NULL,
    "legenda" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FotoImovel_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FotoImovel_imovelId_idx" ON "FotoImovel"("imovelId");

-- CreateIndex
CREATE INDEX "FotoImovel_imovelId_ordem_idx" ON "FotoImovel"("imovelId", "ordem");

-- AddForeignKey
ALTER TABLE "FotoImovel" ADD CONSTRAINT "FotoImovel_imovelId_fkey" FOREIGN KEY ("imovelId") REFERENCES "Imovel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
