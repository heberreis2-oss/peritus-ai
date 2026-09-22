-- CreateEnum
CREATE TYPE "OrigemQuesitoJudicial" AS ENUM ('JUIZO', 'AUTOR', 'REU');

-- CreateTable
CREATE TABLE "QuesitoJudicial" (
    "id" TEXT NOT NULL,
    "dadosJudiciaisId" TEXT NOT NULL,
    "origem" "OrigemQuesitoJudicial" NOT NULL,
    "ordem" INTEGER NOT NULL,
    "texto" TEXT NOT NULL,
    "resposta" TEXT,
    "naoAplicavel" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuesitoJudicial_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "QuesitoJudicial_dadosJudiciaisId_idx" ON "QuesitoJudicial"("dadosJudiciaisId");

-- CreateIndex
CREATE INDEX "QuesitoJudicial_dadosJudiciaisId_origem_ordem_idx" ON "QuesitoJudicial"("dadosJudiciaisId", "origem", "ordem");

-- AddForeignKey
ALTER TABLE "QuesitoJudicial" ADD CONSTRAINT "QuesitoJudicial_dadosJudiciaisId_fkey" FOREIGN KEY ("dadosJudiciaisId") REFERENCES "DadosJudiciais"("id") ON DELETE CASCADE ON UPDATE CASCADE;
