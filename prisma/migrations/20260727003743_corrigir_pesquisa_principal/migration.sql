/*
  Warnings:

  - You are about to drop the column `principal` on the `Vistoria` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "PesquisaMercado" ADD COLUMN     "principal" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Vistoria" DROP COLUMN "principal";
