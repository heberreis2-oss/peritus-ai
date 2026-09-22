-- CreateTable
CREATE TABLE "CalculoInvolutivo" (
    "id" TEXT NOT NULL,
    "avaliacaoId" TEXT NOT NULL,
    "receitaGeralVendas" DECIMAL(15,2),
    "custosUrbanizacao" DECIMAL(15,2),
    "custosConstrucao" DECIMAL(15,2),
    "despesasAdicionais" DECIMAL(15,2),
    "lucroEmpreendedor" DECIMAL(8,4),
    "valorCalculado" DECIMAL(15,2),
    "valorAdotado" DECIMAL(15,2),
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CalculoInvolutivo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CalculoInvolutivo_avaliacaoId_key" ON "CalculoInvolutivo"("avaliacaoId");

-- CreateIndex
CREATE INDEX "CalculoInvolutivo_avaliacaoId_idx" ON "CalculoInvolutivo"("avaliacaoId");

-- AddForeignKey
ALTER TABLE "CalculoInvolutivo" ADD CONSTRAINT "CalculoInvolutivo_avaliacaoId_fkey" FOREIGN KEY ("avaliacaoId") REFERENCES "Avaliacao"("id") ON DELETE CASCADE ON UPDATE CASCADE;
