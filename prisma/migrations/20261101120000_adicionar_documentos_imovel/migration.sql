CREATE TABLE "DocumentoImovel" (
    "id" TEXT NOT NULL,
    "imovelId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "analise" TEXT,
    "dataDocumento" TIMESTAMP(3),
    "nomeArquivo" TEXT NOT NULL,
    "arquivo" TEXT NOT NULL,
    "tipoMime" TEXT NOT NULL DEFAULT 'application/pdf',
    "tamanho" INTEGER NOT NULL,
    "hashSha256" TEXT NOT NULL,
    "incluirNoLaudo" BOOLEAN NOT NULL DEFAULT true,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentoImovel_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DocumentoImovel_imovelId_idx" ON "DocumentoImovel"("imovelId");
CREATE INDEX "DocumentoImovel_imovelId_incluirNoLaudo_ordem_idx" ON "DocumentoImovel"("imovelId", "incluirNoLaudo", "ordem");
CREATE INDEX "DocumentoImovel_tipo_idx" ON "DocumentoImovel"("tipo");

ALTER TABLE "DocumentoImovel"
ADD CONSTRAINT "DocumentoImovel_imovelId_fkey"
FOREIGN KEY ("imovelId") REFERENCES "Imovel"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DocumentoImovel" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "DocumentoImovel" FROM anon, authenticated;
