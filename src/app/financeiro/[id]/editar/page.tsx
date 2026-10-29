import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

import { atualizarMovimentacao } from "../../actions";

type EditarMovimentacaoPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const inputClassName =
  "w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function formatarDataInput(
  data: Date | null,
) {
  if (!data) {
    return "";
  }

  return data.toISOString().slice(0, 10);
}

export default async function EditarMovimentacaoPage({
  params,
}: EditarMovimentacaoPageProps) {
  await exigirSessaoPagina();

  const { id } = await params;

  const [movimentacao, avaliacoes] =
    await Promise.all([
      prisma.movimentacaoFinanceira.findUnique({
        where: {
          id,
        },
      }),

      prisma.avaliacao.findMany({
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
      }),
    ]);

  if (!movimentacao) {
    notFound();
  }

  const atualizarAction =
    atualizarMovimentacao.bind(
      null,
      movimentacao.id,
    );

  return (
    <AppLayout
      title="Editar Movimentação"
      subtitle={`${movimentacao.codigo} — ${movimentacao.descricao}`}
      activeItem="Financeiro"
    >
      <form
        action={atualizarAction}
        className="space-y-6"
      >
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Dados da Movimentação
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <label>
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Tipo *
              </span>

              <select
                name="tipo"
                required
                defaultValue={movimentacao.tipo}
                className={inputClassName}
              >
                <option value="RECEITA">
                  Receita
                </option>

                <option value="DESPESA">
                  Despesa
                </option>
              </select>
            </label>

            <label>
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Status *
              </span>

              <select
                name="status"
                required
                defaultValue={movimentacao.status}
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
            </label>

            <label className="md:col-span-2">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Descrição *
              </span>

              <input
                name="descricao"
                required
                defaultValue={
                  movimentacao.descricao
                }
                className={inputClassName}
              />
            </label>

            <label>
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Categoria
              </span>

              <select
                name="categoria"
                defaultValue={
                  movimentacao.categoria ?? ""
                }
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
            </label>

            <label>
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Valor *
              </span>

              <input
                name="valor"
                required
                inputMode="decimal"
                defaultValue={Number(
                  movimentacao.valor,
                ).toFixed(2)}
                className={inputClassName}
              />
            </label>

            <label>
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Data de vencimento *
              </span>

              <input
                name="dataVencimento"
                type="date"
                required
                defaultValue={formatarDataInput(
                  movimentacao.dataVencimento,
                )}
                className={inputClassName}
              />
            </label>

            <label>
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Data de pagamento
              </span>

              <input
                name="dataPagamento"
                type="date"
                defaultValue={formatarDataInput(
                  movimentacao.dataPagamento,
                )}
                className={inputClassName}
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Vínculos e informações adicionais
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <label className="md:col-span-2">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Avaliação relacionada
              </span>

              <select
                name="avaliacaoId"
                defaultValue={
                  movimentacao.avaliacaoId ??
                  ""
                }
                className={inputClassName}
              >
                <option value="">
                  Nenhuma avaliação vinculada
                </option>

                {avaliacoes.map(
                  (avaliacao) => (
                    <option
                      key={avaliacao.id}
                      value={avaliacao.id}
                    >
                      {avaliacao.codigo} —{" "}
                      {avaliacao.titulo}
                      {avaliacao.imovel?.titulo
                        ? ` — ${avaliacao.imovel.titulo}`
                        : ""}
                      {avaliacao.cliente?.nome
                        ? ` — ${avaliacao.cliente.nome}`
                        : ""}
                    </option>
                  ),
                )}
              </select>
            </label>

            <label>
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Cliente ou fornecedor
              </span>

              <input
                name="clienteFornecedor"
                defaultValue={
                  movimentacao.clienteFornecedor ??
                  ""
                }
                className={inputClassName}
              />
            </label>

            <label>
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Forma de pagamento
              </span>

              <select
                name="formaPagamento"
                defaultValue={
                  movimentacao.formaPagamento ??
                  ""
                }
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
            </label>

            <label>
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Número do documento
              </span>

              <input
                name="numeroDocumento"
                defaultValue={
                  movimentacao.numeroDocumento ??
                  ""
                }
                className={inputClassName}
              />
            </label>

            <label>
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Centro de custo
              </span>

              <input
                name="centroCusto"
                defaultValue={
                  movimentacao.centroCusto ??
                  ""
                }
                className={inputClassName}
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <label>
            <span className="mb-2 block text-sm font-medium text-slate-700">
              Observações
            </span>

            <textarea
              name="observacoes"
              rows={5}
              defaultValue={
                movimentacao.observacoes ??
                ""
              }
              className={`${inputClassName} resize-none`}
            />
          </label>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            href={`/financeiro/${movimentacao.id}`}
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Cancelar
          </Link>

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Salvar alterações
          </button>
        </div>
      </form>
    </AppLayout>
  );
}
