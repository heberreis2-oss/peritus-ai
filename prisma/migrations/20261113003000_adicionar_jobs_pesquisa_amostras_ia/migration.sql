CREATE TYPE "StatusJobPesquisaAmostrasIa" AS ENUM ('PENDENTE', 'PROCESSANDO', 'CONCLUIDO', 'ERRO');

CREATE TABLE "JobPesquisaAmostrasIa" (
    "id" TEXT NOT NULL,
    "avaliacaoId" TEXT NOT NULL,
    "pesquisaId" TEXT NOT NULL,
    "status" "StatusJobPesquisaAmostrasIa" NOT NULL DEFAULT 'PENDENTE',
    "tokenHash" TEXT NOT NULL,
    "entrada" JSONB NOT NULL,
    "resultado" JSONB,
    "mensagem" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    "iniciadoEm" TIMESTAMP(3),
    "concluidoEm" TIMESTAMP(3),
    CONSTRAINT "JobPesquisaAmostrasIa_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "JobPesquisaAmostrasIa_avaliacaoId_pesquisaId_idx" ON "JobPesquisaAmostrasIa"("avaliacaoId", "pesquisaId");
CREATE INDEX "JobPesquisaAmostrasIa_status_idx" ON "JobPesquisaAmostrasIa"("status");
