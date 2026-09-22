-- CreateTable
CREATE TABLE "PatologiaVistoria" (
    "id" TEXT NOT NULL,
    "vistoriaId" TEXT NOT NULL,
    "ambienteId" TEXT,
    "fotoId" TEXT,
    "localizacao" TEXT,
    "tipo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "gravidade" TEXT,
    "recomendacao" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PatologiaVistoria_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PatologiaVistoria_vistoriaId_idx" ON "PatologiaVistoria"("vistoriaId");

-- CreateIndex
CREATE INDEX "PatologiaVistoria_ambienteId_idx" ON "PatologiaVistoria"("ambienteId");

-- CreateIndex
CREATE INDEX "PatologiaVistoria_fotoId_idx" ON "PatologiaVistoria"("fotoId");

-- AddForeignKey
ALTER TABLE "PatologiaVistoria" ADD CONSTRAINT "PatologiaVistoria_vistoriaId_fkey" FOREIGN KEY ("vistoriaId") REFERENCES "Vistoria"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PatologiaVistoria" ADD CONSTRAINT "PatologiaVistoria_ambienteId_fkey" FOREIGN KEY ("ambienteId") REFERENCES "AmbienteVistoria"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PatologiaVistoria" ADD CONSTRAINT "PatologiaVistoria_fotoId_fkey" FOREIGN KEY ("fotoId") REFERENCES "FotoVistoria"("id") ON DELETE SET NULL ON UPDATE CASCADE;
