-- CreateEnum
CREATE TYPE "StatusVistoria" AS ENUM ('AGENDADA', 'EM_ANDAMENTO', 'REALIZADA', 'CANCELADA');

-- CreateTable
CREATE TABLE "Vistoria" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "imovelId" TEXT NOT NULL,
    "avaliacaoId" TEXT,
    "titulo" TEXT NOT NULL,
    "dataAgendada" TIMESTAMP(3),
    "dataRealizada" TIMESTAMP(3),
    "responsavelTecnico" TEXT,
    "registroProfissional" TEXT,
    "acompanhante" TEXT,
    "telefoneAcompanhante" TEXT,
    "condicoesAcesso" TEXT,
    "estadoConservacao" TEXT,
    "infraestrutura" TEXT,
    "caracteristicasObservadas" TEXT,
    "anotacoesTecnicas" TEXT,
    "observacoes" TEXT,
    "status" "StatusVistoria" NOT NULL DEFAULT 'AGENDADA',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vistoria_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Vistoria_codigo_key" ON "Vistoria"("codigo");

-- CreateIndex
CREATE INDEX "Vistoria_imovelId_idx" ON "Vistoria"("imovelId");

-- CreateIndex
CREATE INDEX "Vistoria_avaliacaoId_idx" ON "Vistoria"("avaliacaoId");

-- CreateIndex
CREATE INDEX "Vistoria_status_idx" ON "Vistoria"("status");

-- CreateIndex
CREATE INDEX "Vistoria_dataAgendada_idx" ON "Vistoria"("dataAgendada");

-- AddForeignKey
ALTER TABLE "Vistoria" ADD CONSTRAINT "Vistoria_imovelId_fkey" FOREIGN KEY ("imovelId") REFERENCES "Imovel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vistoria" ADD CONSTRAINT "Vistoria_avaliacaoId_fkey" FOREIGN KEY ("avaliacaoId") REFERENCES "Avaliacao"("id") ON DELETE SET NULL ON UPDATE CASCADE;
