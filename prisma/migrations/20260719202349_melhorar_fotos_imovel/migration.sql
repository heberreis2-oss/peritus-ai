/*
  Warnings:

  - You are about to drop the column `caminho` on the `FotoImovel` table. All the data in the column will be lost.
  - Added the required column `arquivo` to the `FotoImovel` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "FotoImovel" DROP COLUMN "caminho",
ADD COLUMN     "arquivo" TEXT NOT NULL,
ADD COLUMN     "tamanho" INTEGER,
ADD COLUMN     "tipoMime" TEXT;
