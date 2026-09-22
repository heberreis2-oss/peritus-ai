ALTER TABLE "Avaliacao"
ADD COLUMN "retencaoAte" TIMESTAMP(3),
ADD COLUMN "excluidoEm" TIMESTAMP(3),
ADD COLUMN "excluirDefinitivamenteEm" TIMESTAMP(3);

-- Registros existentes recebem 60 dias completos a partir da implantação,
-- evitando qualquer exclusão inesperada durante a migração.
UPDATE "Avaliacao"
SET "retencaoAte" = CURRENT_TIMESTAMP + INTERVAL '60 days';

ALTER TABLE "Avaliacao"
ALTER COLUMN "retencaoAte" SET NOT NULL;

CREATE INDEX "Avaliacao_retencaoAte_idx"
ON "Avaliacao"("retencaoAte");

CREATE INDEX "Avaliacao_excluidoEm_idx"
ON "Avaliacao"("excluidoEm");

CREATE INDEX "Avaliacao_excluirDefinitivamenteEm_idx"
ON "Avaliacao"("excluirDefinitivamenteEm");
