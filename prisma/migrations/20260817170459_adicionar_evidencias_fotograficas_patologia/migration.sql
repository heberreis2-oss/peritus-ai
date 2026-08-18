-- CreateTable
CREATE TABLE "EvidenciaFotoPatologia" (
    "id" TEXT NOT NULL,
    "patologiaId" TEXT NOT NULL,
    "fotoId" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EvidenciaFotoPatologia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EvidenciaFotoPatologia_patologiaId_idx" ON "EvidenciaFotoPatologia"("patologiaId");

-- CreateIndex
CREATE INDEX "EvidenciaFotoPatologia_fotoId_idx" ON "EvidenciaFotoPatologia"("fotoId");

-- CreateIndex
CREATE UNIQUE INDEX "EvidenciaFotoPatologia_patologiaId_fotoId_key" ON "EvidenciaFotoPatologia"("patologiaId", "fotoId");

-- AddForeignKey
ALTER TABLE "EvidenciaFotoPatologia" ADD CONSTRAINT "EvidenciaFotoPatologia_patologiaId_fkey" FOREIGN KEY ("patologiaId") REFERENCES "PatologiaVistoria"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenciaFotoPatologia" ADD CONSTRAINT "EvidenciaFotoPatologia_fotoId_fkey" FOREIGN KEY ("fotoId") REFERENCES "FotoVistoria"("id") ON DELETE CASCADE ON UPDATE CASCADE;
