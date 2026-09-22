-- CreateTable
CREATE TABLE "FotoVistoria" (
    "id" TEXT NOT NULL,
    "vistoriaId" TEXT NOT NULL,
    "nomeArquivo" TEXT NOT NULL,
    "arquivo" TEXT NOT NULL,
    "legenda" TEXT,
    "ambiente" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "tipoMime" TEXT,
    "tamanho" INTEGER,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FotoVistoria_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FotoVistoria_vistoriaId_idx" ON "FotoVistoria"("vistoriaId");

-- CreateIndex
CREATE INDEX "FotoVistoria_vistoriaId_ordem_idx" ON "FotoVistoria"("vistoriaId", "ordem");

-- AddForeignKey
ALTER TABLE "FotoVistoria" ADD CONSTRAINT "FotoVistoria_vistoriaId_fkey" FOREIGN KEY ("vistoriaId") REFERENCES "Vistoria"("id") ON DELETE CASCADE ON UPDATE CASCADE;
