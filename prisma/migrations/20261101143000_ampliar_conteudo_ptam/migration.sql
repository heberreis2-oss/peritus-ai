ALTER TABLE "Imovel"
ADD COLUMN "zonaFiscal" TEXT,
ADD COLUMN "quadra" TEXT,
ADD COLUMN "lote" TEXT,
ADD COLUMN "loteamento" TEXT,
ADD COLUMN "testada" DECIMAL(12,2),
ADD COLUMN "fundos" DECIMAL(12,2),
ADD COLUMN "lateralDireita" DECIMAL(12,2),
ADD COLUMN "lateralEsquerda" DECIMAL(12,2),
ADD COLUMN "areaConstrucaoPrincipal" DECIMAL(12,2),
ADD COLUMN "areaConstrucaoComplementar" DECIMAL(12,2),
ADD COLUMN "areaAverbada" DECIMAL(12,2),
ADD COLUMN "numeroAverbacao" TEXT,
ADD COLUMN "dataAverbacao" TIMESTAMP(3),
ADD COLUMN "conciliacaoDocumental" TEXT;

ALTER TABLE "AmostraMercado"
ADD COLUMN "areaTerreno" DECIMAL(12,2),
ADD COLUMN "areaConstruida" DECIMAL(12,2),
ADD COLUMN "papelComparativo" TEXT,
ADD COLUMN "decisaoUso" TEXT DEFAULT 'ADOTADA',
ADD COLUMN "motivoExclusao" TEXT,
ADD COLUMN "analiseComparativa" TEXT;

CREATE INDEX "AmostraMercado_pesquisaId_decisaoUso_idx"
ON "AmostraMercado"("pesquisaId", "decisaoUso");
