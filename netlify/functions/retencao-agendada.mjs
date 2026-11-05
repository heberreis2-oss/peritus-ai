export default async function retencaoAgendada() {
  const origem = process.env.APP_URL?.trim().replace(/\/$/, "");
  const segredo = process.env.RETENCAO_CRON_SECRET?.trim();

  if (!origem || !segredo) {
    throw new Error("Retenção automática sem APP_URL ou RETENCAO_CRON_SECRET.");
  }

  const resposta = await fetch(`${origem}/api/retencao`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${segredo}`,
    },
    signal: AbortSignal.timeout(25_000),
  });

  if (!resposta.ok) {
    throw new Error(`Retenção automática falhou com HTTP ${resposta.status}.`);
  }
}
