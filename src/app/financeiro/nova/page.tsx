import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

import { criarMovimentacao } from "../actions";

export const dynamic = "force-dynamic";

const inputClassName =
  "w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export default async function NovaMovimentacaoPage() {
  await exigirSessaoPagina();

  const avaliacoes =
    await prisma.avaliacao.findMany({
      where: {
        excluidoEm: null,
        status: {
          not: "CANCELADA",
        },
      },
      orderBy: {
        criadoEm: "desc",
      },
      select: {
        id: true,
        codigo: true,
        titulo: true,
        cliente: {
          select: {
            nome: true,
          },
        },
        imovel: {
          select: {
            titulo: true,
          },
        },
      },
    });

  return (
    <AppLayout
      title="Nova Movimentação"
      subtitle="Cadastre uma nova receita ou despesa"
      activeItem="Financeiro"
    >
      <form
        action={criarMovimentacao}
        className="space-y-6"
      >
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Dados da Movimentação
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="tipo"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Tipo *
              </label>

              <select
                id="tipo"
                name="tipo"
                required
                defaultValue=""
                className={inputClassName}
              >
                <option value="" disabled>
                  Selecione
                </option>

                <option value="RECEITA">
                  Receita
                </option>

                <option value="DESPESA">
                  Despesa
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="status"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Status *
              </label>

              <select
                id="status"
                name="status"
                required
                defaultValue="PENDENTE"
                className={inputClassName}
              >
                <option value="PENDENTE">
                  Pendente
                </option>

                <option value="PAGO">
                  Pago
                </option>

                <option value="ATRASADO">
                  Atrasado
                </option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="descricao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Descrição *
              </label>

              <input
                id="descricao"
                name="descricao"
                type="text"
                required
                placeholder="Ex.: Entrada de honorários da avaliação"
                className={inputClassName}
              />
            </div>

            <div>
              <label
                htmlFor="categoria"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Categoria
              </label>

              <select
                id="categoria"
                name="categoria"
                defaultValue=""
                className={inputClassName}
              >
                <option value="">
                  Selecione
                </option>

                <optgroup label="Receitas">
                  <option value="AVALIACAO_IMOBILIARIA">
                    Avaliação imobiliária
                  </option>

                  <option value="PTAM_LAUDO">
                    PTAM / Laudo
                  </option>

                  <option value="VISTORIA">
                    Vistoria
                  </option>

                  <option value="PERICIA_JUDICIAL">
                    Perícia judicial
                  </option>

                  <option value="CONSULTORIA_IMOBILIARIA">
                    Consultoria imobiliária
                  </option>

                  <option value="CORRETAGEM_COMISSAO">
                    Corretagem / Comissão
                  </option>

                  <option value="REEMBOLSO">
                    Reembolso
                  </option>

                  <option value="OUTRAS_RECEITAS">
                    Outras receitas
                  </option>
                </optgroup>

                <optgroup label="Despesas">
                  <option value="DESLOCAMENTO_COMBUSTIVEL">
                    Deslocamento / Combustível
                  </option>

                  <option value="PEDAGIO_ESTACIONAMENTO">
                    Pedágio / Estacionamento
                  </option>

                  <option value="SOFTWARE_ASSINATURAS">
                    Software / Assinaturas
                  </option>

                  <option value="MARKETING_PUBLICIDADE">
                    Marketing / Publicidade
                  </option>

                  <option value="IMPOSTOS_TAXAS">
                    Impostos / Taxas
                  </option>

                  <option value="CARTORIO_CERTIDOES">
                    Cartório / Certidões
                  </option>

                  <option value="SERVICOS_TERCEIROS">
                    Serviços de terceiros
                  </option>

                  <option value="EQUIPAMENTOS_MATERIAIS">
                    Equipamentos / Materiais
                  </option>

                  <option value="OUTRAS_DESPESAS">
                    Outras despesas
                  </option>
                </optgroup>
              </select>

              <p className="mt-1 text-xs text-slate-500">
                Escolha uma categoria compatível com o tipo da movimentação.
              </p>
            </div>

            <div>
              <label
                htmlFor="valor"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Valor *
              </label>

              <input
                id="valor"
                name="valor"
                type="text"
                inputMode="decimal"
                required
                placeholder="R$ 0,00"
                className={inputClassName}
              />
            </div>

            <div>
              <label
                htmlFor="dataVencimento"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Data de vencimento *
              </label>

              <input
                id="dataVencimento"
                name="dataVencimento"
                type="date"
                required
                className={inputClassName}
              />
            </div>

            <div>
              <label
                htmlFor="dataPagamento"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Data de pagamento
              </label>

              <input
                id="dataPagamento"
                name="dataPagamento"
                type="date"
                className={inputClassName}
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Vínculos
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label
                htmlFor="avaliacaoId"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Avaliação ou trabalho relacionado
              </label>

              <select
                id="avaliacaoId"
                name="avaliacaoId"
                defaultValue=""
                className={inputClassName}
              >
                <option value="">
                  Nenhuma avaliação vinculada
                </option>

                {avaliacoes.map(
                  (avaliacao) => {
                    const detalhes = [
                      avaliacao.imovel?.titulo,
                      avaliacao.cliente?.nome,
                    ]
                      .filter(Boolean)
                      .join(" — ");

                    return (
                      <option
                        key={avaliacao.id}
                        value={avaliacao.id}
                      >
                        {avaliacao.codigo} —{" "}
                        {avaliacao.titulo}
                        {detalhes
                          ? ` — ${detalhes}`
                          : ""}
                      </option>
                    );
                  },
                )}
              </select>

              <p className="mt-1 text-xs text-slate-500">
                Ao selecionar uma avaliação, o cliente vinculado será associado automaticamente à movimentação.
              </p>
            </div>

            <div>
              <label
                htmlFor="clienteFornecedor"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Cliente ou fornecedor
              </label>

              <input
                id="clienteFornecedor"
                name="clienteFornecedor"
                type="text"
                placeholder="Nome do cliente ou fornecedor"
                className={inputClassName}
              />
            </div>

            <div>
              <label
                htmlFor="formaPagamento"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Forma de pagamento
              </label>

              <select
                id="formaPagamento"
                name="formaPagamento"
                defaultValue=""
                className={inputClassName}
              >
                <option value="">
                  Selecione
                </option>

                <option value="PIX">
                  Pix
                </option>

                <option value="BOLETO">
                  Boleto
                </option>

                <option value="TRANSFERENCIA_BANCARIA">
                  Transferência bancária
                </option>

                <option value="CARTAO">
                  Cartão
                </option>

                <option value="DINHEIRO">
                  Dinheiro
                </option>

                <option value="OUTRA">
                  Outra
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="numeroDocumento"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Número do documento
              </label>

              <input
                id="numeroDocumento"
                name="numeroDocumento"
                type="text"
                placeholder="Nota fiscal, recibo ou referência"
                className={inputClassName}
              />
            </div>

            <div>
              <label
                htmlFor="centroCusto"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Centro de custo
              </label>

              <input
                id="centroCusto"
                name="centroCusto"
                type="text"
                placeholder="Ex.: Operacional ou Administrativo"
                className={inputClassName}
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Observações
          </h2>

          <textarea
            id="observacoes"
            name="observacoes"
            rows={5}
            placeholder="Digite informações adicionais sobre a movimentação..."
            className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            href="/financeiro"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Cancelar
          </Link>

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Salvar Movimentação
          </button>
        </div>
      </form>
    </AppLayout>
  );
}
