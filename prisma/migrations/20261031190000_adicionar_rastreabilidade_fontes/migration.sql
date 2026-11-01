-- Campos de rastreabilidade inspirados nas fichas de fontes do PTAM.
-- A migração é preparada para revisão e não deve ser aplicada automaticamente.
ALTER TABLE "AmostraMercado"
ADD COLUMN "codigoFonte" TEXT,
ADD COLUMN "situacaoFonte" TEXT,
ADD COLUMN "dataVerificacaoFonte" TIMESTAMP(3);

ALTER TABLE "Imovel"
ADD COLUMN "matricula" TEXT,
ADD COLUMN "cnm" TEXT,
ADD COLUMN "cartorioRegistro" TEXT,
ADD COLUMN "titularDocumental" TEXT,
ADD COLUMN "cadastroMunicipal" TEXT,
ADD COLUMN "gravamesInformados" TEXT;

ALTER TABLE "FotoVistoria"
ADD COLUMN "origemImagem" TEXT NOT NULL DEFAULT 'ORIGINAL';
