CREATE TABLE "EvidenciaFonteAmostra" (
    "id" TEXT NOT NULL,
    "amostraId" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "nomeArquivo" TEXT NOT NULL,
    "arquivo" TEXT NOT NULL,
    "tipoMime" TEXT NOT NULL,
    "tamanho" INTEGER NOT NULL,
    "hashSha256" TEXT NOT NULL,
    "incluirNoLaudo" BOOLEAN NOT NULL DEFAULT true,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EvidenciaFonteAmostra_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "EvidenciaFonteAmostra_amostraId_idx" ON "EvidenciaFonteAmostra"("amostraId");
CREATE INDEX "EvidenciaFonteAmostra_amostraId_incluirNoLaudo_ordem_idx" ON "EvidenciaFonteAmostra"("amostraId", "incluirNoLaudo", "ordem");

ALTER TABLE "EvidenciaFonteAmostra"
ADD CONSTRAINT "EvidenciaFonteAmostra_amostraId_fkey"
FOREIGN KEY ("amostraId") REFERENCES "AmostraMercado"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "EvidenciaFonteAmostra" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "EvidenciaFonteAmostra" FROM anon, authenticated;
