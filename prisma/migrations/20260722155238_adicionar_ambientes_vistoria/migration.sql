-- AlterTable
ALTER TABLE "FotoVistoria" ADD COLUMN     "ambienteId" TEXT;

-- CreateTable
CREATE TABLE "AmbienteVistoria" (
    "id" TEXT NOT NULL,
    "vistoriaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" TEXT,
    "descricao" TEXT,
    "caracteristicas" TEXT,
    "observacoes" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AmbienteVistoria_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AmbienteVistoria_vistoriaId_idx" ON "AmbienteVistoria"("vistoriaId");

-- CreateIndex
CREATE INDEX "AmbienteVistoria_vistoriaId_ordem_idx" ON "AmbienteVistoria"("vistoriaId", "ordem");

-- CreateIndex
CREATE INDEX "FotoVistoria_ambienteId_idx" ON "FotoVistoria"("ambienteId");

-- AddForeignKey
ALTER TABLE "FotoVistoria" ADD CONSTRAINT "FotoVistoria_ambienteId_fkey" FOREIGN KEY ("ambienteId") REFERENCES "AmbienteVistoria"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AmbienteVistoria" ADD CONSTRAINT "AmbienteVistoria_vistoriaId_fkey" FOREIGN KEY ("vistoriaId") REFERENCES "Vistoria"("id") ON DELETE CASCADE ON UPDATE CASCADE;
