import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

/*
 * =========================================================
 * CADASTRAR PROFISSIONAL
 * =========================================================
 */

async function cadastrarProfissional(
  formData: FormData,
) {
  "use server";
  await exigirSessaoPagina();

  const nome = String(
    formData.get("nome") ?? "",
  ).trim();

  const titulo = String(
    formData.get("titulo") ?? "",
  ).trim();

  const creci = String(
    formData.get("creci") ?? "",
  ).trim();

  const cnai = String(
    formData.get("cnai") ?? "",
  ).trim();

  const telefone = String(
    formData.get("telefone") ?? "",
  ).trim();

  const email = String(
    formData.get("email") ?? "",
  ).trim();

  if (!nome) {
    throw new Error(
      "Informe o nome do profissional.",
    );
  }

  await prisma.profissional.create({
    data: {
      nome,
      titulo: titulo || null,
      creci: creci || null,
      cnai: cnai || null,
      telefone: telefone || null,
      email: email || null,
    },
  });

  revalidatePath("/profissionais");
}

/*
 * =========================================================
 * EXCLUIR PROFISSIONAL
 * =========================================================
 */

async function excluirProfissional(
  formData: FormData,
) {
  "use server";
  await exigirSessaoPagina();

  const id = String(
    formData.get("id") ?? "",
  ).trim();

  if (!id) {
    return;
  }

  await prisma.profissional.delete({
    where: {
      id,
    },
  });

  revalidatePath("/profissionais");
}

/*
 * =========================================================
 * PÁGINA
 * =========================================================
 */

export default async function ProfissionaisPage() {
  await exigirSessaoPagina();

  const profissionais =
    await prisma.profissional.findMany({
      orderBy: {
        nome: "asc",
      },
    });

  return (
    <AppLayout
      title="Profissionais"
      subtitle="Cadastre os responsáveis técnicos utilizados nas avaliações e laudos"
      activeItem="Profissionais"
    >
      <div className="space-y-6">
        {/*
         * =================================================
         * NOVO PROFISSIONAL
         * =================================================
         */}

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
              Responsável técnico
            </p>

            <h2 className="mt-2 text-xl font-bold text-slate-950">
              Novo profissional
            </h2>

            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Cadastre os dados do responsável
              técnico uma única vez. Esses dados
              poderão ser utilizados posteriormente
              nas avaliações, vistorias e laudos.
            </p>
          </div>

          <form
            action={cadastrarProfissional}
            className="mt-6"
          >
            <div className="grid gap-5 md:grid-cols-2">
              {/*
               * ===========================================
               * NOME
               * ===========================================
               */}

              <div>
                <label
                  htmlFor="nome"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Nome *
                </label>

                <input
                  id="nome"
                  name="nome"
                  type="text"
                  required
                  placeholder="Ex.: Heber Reis"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/*
               * ===========================================
               * QUALIFICAÇÃO
               * ===========================================
               */}

              <div>
                <label
                  htmlFor="titulo"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Qualificação profissional
                </label>

                <input
                  id="titulo"
                  name="titulo"
                  type="text"
                  placeholder="Ex.: Perito Avaliador"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/*
               * ===========================================
               * CRECI
               * ===========================================
               */}

              <div>
                <label
                  htmlFor="creci"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  CRECI
                </label>

                <input
                  id="creci"
                  name="creci"
                  type="text"
                  placeholder="Ex.: 00000-F"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Informe o número exatamente como
                  consta no registro profissional.
                </p>
              </div>

              {/*
               * ===========================================
               * CNAI
               * ===========================================
               */}

              <div>
                <label
                  htmlFor="cnai"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  CNAI
                </label>

                <input
                  id="cnai"
                  name="cnai"
                  type="text"
                  placeholder="Ex.: 00000"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Cadastro Nacional de Avaliadores
                  Imobiliários.
                </p>
              </div>

              {/*
               * ===========================================
               * TELEFONE
               * ===========================================
               */}

              <div>
                <label
                  htmlFor="telefone"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Telefone
                </label>

                <input
                  id="telefone"
                  name="telefone"
                  type="text"
                  placeholder="Ex.: (44) 99999-9999"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/*
               * ===========================================
               * E-MAIL
               * ===========================================
               */}

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  E-mail
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Ex.: profissional@email.com"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-slate-200 pt-5">
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-700 px-6 text-sm font-bold text-white transition hover:bg-blue-800"
              >
                Cadastrar profissional
              </button>
            </div>
          </form>
        </section>

        {/*
         * =================================================
         * PROFISSIONAIS CADASTRADOS
         * =================================================
         */}

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <h2 className="text-xl font-bold text-slate-950">
              Profissionais cadastrados
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {profissionais.length}{" "}
              {profissionais.length === 1
                ? "profissional cadastrado"
                : "profissionais cadastrados"}
              .
            </p>
          </div>

          {profissionais.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <p className="font-semibold text-slate-700">
                Nenhum profissional cadastrado
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Utilize o formulário acima para
                cadastrar o primeiro responsável
                técnico.
              </p>
            </div>
          ) : (
            <div className="mt-6 overflow-hidden rounded-xl border border-slate-200">
              <div className="divide-y divide-slate-200">
                {profissionais.map(
                  (profissional) => (
                    <div
                      key={profissional.id}
                      className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div>
                        <p className="text-base font-bold text-slate-950">
                          {profissional.nome}
                        </p>

                        <p className="mt-1 text-sm text-slate-600">
                          {profissional.titulo ||
                            "Qualificação não informada"}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
                          <span>
                            <strong className="text-slate-800">
                              CRECI:
                            </strong>{" "}
                            {profissional.creci ||
                              "Não informado"}
                          </span>

                          <span>
                            <strong className="text-slate-800">
                              CNAI:
                            </strong>{" "}
                            {profissional.cnai ||
                              "Não informado"}
                          </span>

                          {profissional.telefone ? (
                            <span>
                              <strong className="text-slate-800">
                                Telefone:
                              </strong>{" "}
                              {profissional.telefone}
                            </span>
                          ) : null}

                          {profissional.email ? (
                            <span>
                              <strong className="text-slate-800">
                                E-mail:
                              </strong>{" "}
                              {profissional.email}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <form
                        action={excluirProfissional}
                      >
                        <input
                          type="hidden"
                          name="id"
                          value={profissional.id}
                        />

                        <button
                          type="submit"
                          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                        >
                          Excluir
                        </button>
                      </form>
                    </div>
                  ),
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}