-- AlterTable
ALTER TABLE "DadosJudiciais" ADD COLUMN     "dataDiligencia" TIMESTAMP(3),
ADD COLUMN     "descricaoDiligencia" TEXT,
ADD COLUMN     "documentosAnalisados" TEXT,
ADD COLUMN     "localDiligencia" TEXT,
ADD COLUMN     "objetoPericia" TEXT,
ADD COLUMN     "observacoesProcessuais" TEXT;
