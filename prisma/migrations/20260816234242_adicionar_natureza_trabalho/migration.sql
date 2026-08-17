-- CreateEnum
CREATE TYPE "NaturezaTrabalho" AS ENUM ('EXTRAJUDICIAL', 'JUDICIAL');

-- AlterTable
ALTER TABLE "Avaliacao" ADD COLUMN     "naturezaTrabalho" "NaturezaTrabalho" NOT NULL DEFAULT 'EXTRAJUDICIAL';
