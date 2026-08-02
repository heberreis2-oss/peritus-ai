import AppLayout from "@/components/AppLayout";
import {
  FinalidadeAvaliacao,
  StatusPesquisa,
  TipoImovel,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

type NovaPesquisaPageProps = {
  params: Promise<{
    id: string;
  }>;
};

function textoObrigatorio(
  formData: FormData,
  campo: string,
): string {
  const valor = formData.get(campo);

  if (typeof valor !== "string" || !valor.trim()) {
    throw new Error(`O campo "${campo}" é obrigatório.`);
  }

  return valor.trim();
}

function textoOpcional(
  formData: FormData,
  campo: string,
): string | null {
  const valor = formData.get(campo);

  if (typeof valor !== "string") {
    return null;
  }

  const texto = valor.trim();

  return texto || null;
}

function numeroOpcional(
  formData: FormData,
  campo: string,
): string | null {
  const valor = textoOpcional(formData, campo);

  if (!valor) {
    return null;
  }

  const normalizado = valor
    .replace(/\./g, "")
    .replace(",", ".");

  const numero = Number(normalizado);

  if (!Number.isFinite(numero)) {
    throw new Error(`O campo "${campo}" possui um valor inválido.`);
  }

  return normalizado;
}

function inteiroOpcional(
  formData: FormData,
  campo: string,
): number | null {
  const valor = textoOpcional(formData, campo);

  if (!valor) {
    return null;
  }

  const numero = Number.parseInt(valor, 10);

  if (!Number.isInteger(numero) || numero < 0) {
    throw new Error(`O campo "${campo}" possui um valor inválido.`);
  }

  return numero;
}

function dataOpcional(
  formData: FormData,
  campo: string,
): Date | null {
  const valor = textoOpcional(formData, campo);

  if (!valor) {
    return null;
  }

  const data = new Date(`${valor}T12:00:00.000Z`);

  if (Number.isNaN(data.getTime())) {
    throw new Error(`O campo "${campo}" possui uma data inválida.`);
  }

  return data;
}

function gerarCodigoPesquisa(): string {
  const hoje = new Date();

  const ano = String(hoje.getFullYear());
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");

  const sufixo = randomUUID()
    .replaceAll("-", "")
    .slice(0, 6)
    .toUpperCase();

  return `PES-${ano}${mes}${dia}-${sufixo}`;
}

export default async function NovaPesquisaPage({
  params,
}: NovaPesquisaPageProps) {
  const { id } = await params;

  const avaliacao = await prisma.avaliacao.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
      codigo: true,
      titulo: true,
      finalidade: true,
      imovel: {
        select: {
          tipo: true,
          cidade: true,
          estado: true,
          bairro: true,
        },
      },
    },
  });

  if (!avaliacao) {
    notFound();
  }

  const avaliacaoId = avaliacao.id;
  const pesquisasUrl = `/avaliacoes/${avaliacaoId}/pesquisas`;

  async function criarPesquisa(formData: FormData) {
    "use server";

    const avaliacaoExiste = await prisma.avaliacao.findUnique({
      where: {
        id: avaliacaoId,
      },
      select: {
        id: true,
      },
    });

    if (!avaliacaoExiste) {
      throw new Error("Avaliação não encontrada.");
    }

    const titulo = textoObrigatorio(formData, "titulo");

    const finalidade = textoOpcional(
      formData,
      "finalidade",
    ) as FinalidadeAvaliacao | null;

    const tipologia = textoOpcional(
      formData,
      "tipologia",
    ) as TipoImovel | null;

    const status = (
      textoOpcional(formData, "status") ??
      StatusPesquisa.RASCUNHO
    ) as StatusPesquisa;

    const pesquisa = await prisma.pesquisaMercado.create({
      data: {
        codigo: gerarCodigoPesquisa(),
        avaliacaoId,
        titulo,
        finalidade,
        cidade: textoOpcional(formData, "cidade"),
        estado: textoOpcional(formData, "estado"),
        bairroRegiao: textoOpcional(
          formData,
          "bairroRegiao",
        ),
        tipologia,
        areaMinima: numeroOpcional(
          formData,
          "areaMinima",
        ),
        areaMaxima: numeroOpcional(
          formData,
          "areaMaxima",
        ),
        valorMinimo: numeroOpcional(
          formData,
          "valorMinimo",
        ),
        valorMaximo: numeroOpcional(
          formData,
          "valorMaximo",
        ),
        quantidadeAmostras: inteiroOpcional(
          formData,
          "quantidadeAmostras",
        ),
        dataPesquisa: dataOpcional(
          formData,
          "dataPesquisa",
        ),
        observacoes: textoOpcional(
          formData,
          "observacoes",
        ),
        status,
      },
      select: {
        id: true,
      },
    });

    revalidatePath(
      `/avaliacoes/${avaliacaoId}`,
    );

    revalidatePath(pesquisasUrl);

    redirect(`${pesquisasUrl}/${pesquisa.id}`);
  }

  const inputClassName =
    "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  const labelClassName =
    "text-sm font-semibold text-slate-700";

  return (
    <AppLayout
      title="Nova pesquisa de mercado"
      subtitle={`${avaliacao.codigo} — ${avaliacao.titulo}`}
      activeItem="Avaliações"
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <Link
            href={pesquisasUrl}
            className="text-sm font-semibold text-slate-600 transition hover:text-blue-700"
          >
            ← Voltar para pesquisas
          </Link>

          <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Cadastrar pesquisa de mercado
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Preencha os dados gerais da pesquisa vinculada a esta avaliação.
          </p>
        </div>

        <form
          action={criarPesquisa}
          className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <section>
            <h3 className="text-lg font-bold text-slate-900">
              Identificação
            </h3>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <label className="md:col-span-2">
                <span className={labelClassName}>
                  Título *
                </span>

                <input
                  type="text"
                  name="titulo"
                  required
                  placeholder="Ex.: Pesquisa de apartamentos no Centro"
                  className={inputClassName}
                />
              </label>

              <label>
                <span className={labelClassName}>
                  Finalidade
                </span>

                <select
                  name="finalidade"
                  defaultValue={
                    avaliacao.finalidade ?? ""
                  }
                  className={inputClassName}
                >
                  <option value="">
                    Selecione
                  </option>
                  <option value="COMPRA_VENDA">
                    Compra e venda
                  </option>
                  <option value="LOCACAO">
                    Locação
                  </option>
                  <option value="FINANCIAMENTO">
                    Financiamento
                  </option>
                  <option value="GARANTIA">
                    Garantia
                  </option>
                  <option value="JUDICIAL">
                    Judicial
                  </option>
                  <option value="INVENTARIO">
                    Inventário
                  </option>
                  <option value="DESAPROPRIACAO">
                    Desapropriação
                  </option>
                  <option value="OUTRA">
                    Outra
                  </option>
                </select>
              </label>

              <label>
                <span className={labelClassName}>
                  Status
                </span>

                <select
                  name="status"
                  defaultValue="RASCUNHO"
                  className={inputClassName}
                >
                  <option value="RASCUNHO">
                    Rascunho
                  </option>
                  <option value="EM_ANDAMENTO">
                    Em andamento
                  </option>
                  <option value="CONCLUIDA">
                    Concluída
                  </option>
                </select>
              </label>

              <label>
                <span className={labelClassName}>
                  Tipologia
                </span>

                <select
                  name="tipologia"
                  defaultValue={
                    avaliacao.imovel?.tipo ?? ""
                  }
                  className={inputClassName}
                >
                  <option value="">
                    Selecione
                  </option>
                  <option value="APARTAMENTO">
                    Apartamento
                  </option>
                  <option value="CASA">
                    Casa
                  </option>
                  <option value="TERRENO">
                    Terreno
                  </option>
                  <option value="SALA_COMERCIAL">
                    Sala comercial
                  </option>
                  <option value="LOJA">
                    Loja
                  </option>
                  <option value="GALPAO">
                    Galpão
                  </option>
                  <option value="PREDIO">
                    Prédio
                  </option>
                  <option value="RURAL">
                    Rural
                  </option>
                  <option value="OUTRO">
                    Outro
                  </option>
                </select>
              </label>

              <label>
                <span className={labelClassName}>
                  Data da pesquisa
                </span>

                <input
                  type="date"
                  name="dataPesquisa"
                  className={inputClassName}
                />
              </label>
            </div>
          </section>

          <section className="border-t border-slate-200 pt-6">
            <h3 className="text-lg font-bold text-slate-900">
              Região pesquisada
            </h3>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <label>
                <span className={labelClassName}>
                  Cidade
                </span>

                <input
                  type="text"
                  name="cidade"
                  defaultValue={
                    avaliacao.imovel?.cidade ?? ""
                  }
                  className={inputClassName}
                />
              </label>

              <label>
                <span className={labelClassName}>
                  Estado
                </span>

                <input
                  type="text"
                  name="estado"
                  maxLength={2}
                  defaultValue={
                    avaliacao.imovel?.estado ?? ""
                  }
                  placeholder="UF"
                  className={inputClassName}
                />
              </label>

              <label>
                <span className={labelClassName}>
                  Bairro ou região
                </span>

                <input
                  type="text"
                  name="bairroRegiao"
                  defaultValue={
                    avaliacao.imovel?.bairro ?? ""
                  }
                  className={inputClassName}
                />
              </label>
            </div>
          </section>

          <section className="border-t border-slate-200 pt-6">
            <h3 className="text-lg font-bold text-slate-900">
              Faixas da pesquisa
            </h3>

            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <label>
                <span className={labelClassName}>
                  Área mínima (m²)
                </span>

                <input
                  type="text"
                  inputMode="decimal"
                  name="areaMinima"
                  placeholder="0,00"
                  className={inputClassName}
                />
              </label>

              <label>
                <span className={labelClassName}>
                  Área máxima (m²)
                </span>

                <input
                  type="text"
                  inputMode="decimal"
                  name="areaMaxima"
                  placeholder="0,00"
                  className={inputClassName}
                />
              </label>

              <label>
                <span className={labelClassName}>
                  Quantidade prevista
                </span>

                <input
                  type="number"
                  min={0}
                  name="quantidadeAmostras"
                  className={inputClassName}
                />
              </label>

              <label>
                <span className={labelClassName}>
                  Valor mínimo (R$)
                </span>

                <input
                  type="text"
                  inputMode="decimal"
                  name="valorMinimo"
                  placeholder="0,00"
                  className={inputClassName}
                />
              </label>

              <label>
                <span className={labelClassName}>
                  Valor máximo (R$)
                </span>

                <input
                  type="text"
                  inputMode="decimal"
                  name="valorMaximo"
                  placeholder="0,00"
                  className={inputClassName}
                />
              </label>
            </div>
          </section>

          <section className="border-t border-slate-200 pt-6">
            <label>
              <span className={labelClassName}>
                Observações
              </span>

              <textarea
                name="observacoes"
                rows={5}
                placeholder="Registre informações adicionais sobre a pesquisa."
                className={inputClassName}
              />
            </label>
          </section>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-end">
            <Link
              href={pesquisasUrl}
              className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancelar
            </Link>

            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              Salvar pesquisa
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}