import { exigirSessaoPagina } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";

import { salvarDadosJudiciais } from "./actions";

type DadosJudiciaisPageProps = {
  params: Promise<{
    id: string;
  }>;

  searchParams: Promise<{
    salvo?: string;
  }>;
};

type DocumentoPadrao = {
  campo: string;
  descricao: string;
  ajuda: string;
};

const DOCUMENTOS_PADRAO: DocumentoPadrao[] = [
  {
    campo: "documentoMatricula",
    descricao: "Matrícula do imóvel",
    ajuda:
      "Marque somente se a matrícula ou certidão equivalente tiver sido efetivamente examinada.",
  },

  {
    campo: "documentoIPTU",
    descricao: "Carnê ou espelho de IPTU",
    ajuda:
      "Marque somente se o documento fiscal tiver sido efetivamente consultado.",
  },

  {
    campo: "documentoPlanta",
    descricao: "Plantas ou projetos do imóvel",
    ajuda:
      "Planta arquitetônica, projeto aprovado ou documento técnico equivalente.",
  },

  {
    campo: "documentoCertidao",
    descricao: "Certidões apresentadas",
    ajuda:
      "Certidões utilizadas como elemento da análise técnica.",
  },

  {
    campo: "documentoAutos",
    descricao: "Documentos constantes nos autos",
    ajuda:
      "Marque quando documentos do processo tiverem sido efetivamente examinados.",
  },

  {
    campo: "documentoEscritura",
    descricao: "Escritura pública",
    ajuda:
      "Marque somente se a escritura tiver integrado a documentação analisada.",
  },

  {
    campo: "documentoContrato",
    descricao: "Contrato ou instrumento particular",
    ajuda:
      "Contrato de compra e venda, cessão ou outro instrumento efetivamente analisado.",
  },

  {
    campo: "documentoCondominio",
    descricao: "Documentos do condomínio",
    ajuda:
      "Convenção, declaração, demonstrativo ou outro documento condominial relevante.",
  },
];

function Campo({
  label,
  name,
  defaultValue,
  required = false,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="block text-sm font-semibold text-slate-700"
      >
        {label}

        {required ? (
          <span className="ml-1 text-red-500">
            *
          </span>
        ) : null}
      </label>

      <input
        id={name}
        name={name}
        type="text"
        defaultValue={defaultValue ?? ""}
        required={required}
        placeholder={placeholder}
        className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
      />
    </div>
  );
}

function AreaTexto({
  label,
  name,
  defaultValue,
  required = false,
  placeholder,
  rows = 5,
  descricao,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  required?: boolean;
  placeholder?: string;
  rows?: number;
  descricao?: string;
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="block text-sm font-semibold text-slate-700"
      >
        {label}

        {required ? (
          <span className="ml-1 text-red-500">
            *
          </span>
        ) : null}
      </label>

      {descricao ? (
        <p className="mt-1 text-xs leading-5 text-slate-500">
          {descricao}
        </p>
      ) : null}

      <textarea
        id={name}
        name={name}
        defaultValue={defaultValue ?? ""}
        required={required}
        placeholder={placeholder}
        rows={rows}
        className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
      />
    </div>
  );
}

function normalizarTexto(
  valor: string,
) {
  return valor
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      "",
    )
    .replace(/\s+/g, " ");
}

function separarDocumentos(
  valor:
    | string
    | null
    | undefined,
) {
  if (!valor?.trim()) {
    return [];
  }

  return valor
    .split(/\r?\n|;/)
    .flatMap((linha) => {
      /*
       * Compatibilidade com cadastros
       * antigos que usavam uma frase
       * separada por vírgulas.
       */
      if (
        linha.includes(",") &&
        !DOCUMENTOS_PADRAO.some(
          (documento) =>
            normalizarTexto(
              linha,
            ) ===
            normalizarTexto(
              documento.descricao,
            ),
        )
      ) {
        return linha.split(",");
      }

      return [linha];
    })
    .map((item) =>
      item.trim(),
    )
    .filter(Boolean);
}

function documentoEstaMarcado(
  documentosExistentes: string[],
  descricao: string,
) {
  const descricaoNormalizada =
    normalizarTexto(descricao);

  return documentosExistentes.some(
    (documento) => {
      const documentoNormalizado =
        normalizarTexto(
          documento,
        );

      if (
        documentoNormalizado ===
        descricaoNormalizada
      ) {
        return true;
      }

      /*
       * Compatibilidade com textos
       * antigos mais genéricos.
       */
      if (
        descricaoNormalizada.includes(
          "matricula",
        ) &&
        documentoNormalizado.includes(
          "matricula",
        )
      ) {
        return true;
      }

      if (
        descricaoNormalizada.includes(
          "iptu",
        ) &&
        documentoNormalizado.includes(
          "iptu",
        )
      ) {
        return true;
      }

      if (
        descricaoNormalizada.includes(
          "autos",
        ) &&
        documentoNormalizado.includes(
          "autos",
        )
      ) {
        return true;
      }

      if (
        descricaoNormalizada.includes(
          "planta",
        ) &&
        documentoNormalizado.includes(
          "planta",
        )
      ) {
        return true;
      }

      if (
        descricaoNormalizada.includes(
          "certido",
        ) &&
        documentoNormalizado.includes(
          "certido",
        )
      ) {
        return true;
      }

      if (
        descricaoNormalizada.includes(
          "escritura",
        ) &&
        documentoNormalizado.includes(
          "escritura",
        )
      ) {
        return true;
      }

      if (
        descricaoNormalizada.includes(
          "contrato",
        ) &&
        documentoNormalizado.includes(
          "contrato",
        )
      ) {
        return true;
      }

      if (
        descricaoNormalizada.includes(
          "condominio",
        ) &&
        documentoNormalizado.includes(
          "condominio",
        )
      ) {
        return true;
      }

      return false;
    },
  );
}

function obterOutrosDocumentos(
  documentosExistentes: string[],
) {
  return documentosExistentes
    .filter(
      (documento) =>
        !DOCUMENTOS_PADRAO.some(
          (padrao) =>
            documentoEstaMarcado(
              [documento],
              padrao.descricao,
            ),
        ),
    )
    .join("\n");
}

export default async function DadosJudiciaisPage({
  params,
  searchParams,
}: DadosJudiciaisPageProps) {
  await exigirSessaoPagina();

  const { id } =
    await params;

  const { salvo } =
    await searchParams;

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id,
      },

      select: {
        id: true,
        codigo: true,
        titulo: true,
        naturezaTrabalho: true,

        dadosJudiciais: {
          select: {
            numeroProcesso: true,
            tribunal: true,
            comarca: true,
            vara: true,

            autorRequerente: true,
            reuRequerido: true,

            magistrado: true,

            objetoPericia: true,

            dataDiligencia: true,
            localDiligencia: true,
            descricaoDiligencia:
              true,

            documentosAnalisados:
              true,

            observacoesProcessuais:
              true,
          },
        },
      },
    });

  if (!avaliacao) {
    notFound();
  }

  if (
    avaliacao.naturezaTrabalho !==
    "JUDICIAL"
  ) {
    notFound();
  }

  const salvar =
    salvarDadosJudiciais.bind(
      null,
      avaliacao.id,
    );

  const documentosExistentes =
    separarDocumentos(
      avaliacao.dadosJudiciais
        ?.documentosAnalisados,
    );

  const outrosDocumentos =
    obterOutrosDocumentos(
      documentosExistentes,
    );

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:py-10">
        <Link
          href={`/avaliacoes/${avaliacao.id}`}
          className="inline-flex text-sm font-semibold text-slate-600 transition hover:text-slate-950"
        >
          ← Voltar para a
          avaliação
        </Link>

        {salvo === "1" ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-800">
            Dados judiciais salvos
            com sucesso.
          </div>
        ) : null}

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="border-b border-slate-200 pb-6">
            <span className="inline-flex rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
              Judicial
            </span>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Dados Judiciais
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              {avaliacao.codigo} —{" "}
              {avaliacao.titulo}
            </p>

            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-500">
              Preencha os dados
              processuais e registre
              somente informações que
              possam ser efetivamente
              sustentadas no trabalho
              técnico.
            </p>
          </div>

          <form
            action={salvar}
            className="mt-8 space-y-8"
          >
            <section>
              <h2 className="text-lg font-bold text-slate-950">
                Identificação
                processual
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Dados do processo,
                do juízo e das
                partes.
              </p>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Campo
                    label="Número do processo"
                    name="numeroProcesso"
                    defaultValue={
                      avaliacao
                        .dadosJudiciais
                        ?.numeroProcesso
                    }
                    required
                    placeholder="Ex.: 0000000-00.0000.0.00.0000"
                  />
                </div>

                <Campo
                  label="Tribunal"
                  name="tribunal"
                  defaultValue={
                    avaliacao
                      .dadosJudiciais
                      ?.tribunal
                  }
                  required
                  placeholder="Ex.: Tribunal de Justiça do Estado do Paraná"
                />

                <Campo
                  label="Comarca"
                  name="comarca"
                  defaultValue={
                    avaliacao
                      .dadosJudiciais
                      ?.comarca
                  }
                  required
                  placeholder="Ex.: Maringá"
                />

                <Campo
                  label="Vara"
                  name="vara"
                  defaultValue={
                    avaliacao
                      .dadosJudiciais
                      ?.vara
                  }
                  required
                  placeholder="Ex.: 2ª Vara Cível"
                />

                <Campo
                  label="Magistrado"
                  name="magistrado"
                  defaultValue={
                    avaliacao
                      .dadosJudiciais
                      ?.magistrado
                  }
                  placeholder="Opcional nesta etapa"
                />

                <Campo
                  label="Autor / Requerente"
                  name="autorRequerente"
                  defaultValue={
                    avaliacao
                      .dadosJudiciais
                      ?.autorRequerente
                  }
                  required
                />

                <Campo
                  label="Réu / Requerido"
                  name="reuRequerido"
                  defaultValue={
                    avaliacao
                      .dadosJudiciais
                      ?.reuRequerido
                  }
                  required
                />
              </div>
            </section>

            <section className="border-t border-slate-200 pt-8">
              <h2 className="text-lg font-bold text-slate-950">
                Perícia e
                diligência
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Registre o objeto
                determinado para a
                perícia e os elementos
                da diligência técnica.
              </p>

              <div className="mt-5 space-y-5">
                <AreaTexto
                  label="Objeto da perícia"
                  name="objetoPericia"
                  defaultValue={
                    avaliacao
                      .dadosJudiciais
                      ?.objetoPericia
                  }
                  required
                  placeholder="Descreva de forma objetiva o que deve ser apurado na perícia."
                  rows={5}
                />

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="dataDiligencia"
                      className="block text-sm font-semibold text-slate-700"
                    >
                      Data da
                      diligência
                    </label>

                    <input
                      id="dataDiligencia"
                      name="dataDiligencia"
                      type="date"
                      defaultValue={
                        avaliacao
                          .dadosJudiciais
                          ?.dataDiligencia
                          ? avaliacao.dadosJudiciais.dataDiligencia
                              .toISOString()
                              .slice(
                                0,
                                10,
                              )
                          : ""
                      }
                      className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                    />
                  </div>

                  <Campo
                    label="Local da diligência"
                    name="localDiligencia"
                    defaultValue={
                      avaliacao
                        .dadosJudiciais
                        ?.localDiligencia
                    }
                    placeholder="Ex.: endereço do imóvel ou local determinado pelo juízo"
                  />
                </div>

                <AreaTexto
                  label="Descrição da diligência"
                  name="descricaoDiligencia"
                  defaultValue={
                    avaliacao
                      .dadosJudiciais
                      ?.descricaoDiligencia
                  }
                  placeholder="Registre presença das partes, condições de acesso, ocorrências e procedimentos realizados."
                  rows={5}
                />
              </div>
            </section>

            <section className="border-t border-slate-200 pt-8">
              <div>
                <h2 className="text-lg font-bold text-slate-950">
                  Documentos
                  efetivamente
                  analisados
                </h2>

                <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
                  Marque somente os
                  documentos que foram
                  efetivamente
                  disponibilizados e
                  examinados pelo
                  avaliador. O PERITUS
                  não incluirá
                  automaticamente
                  documentos no laudo.
                </p>
              </div>

              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-950">
                  Atenção
                </p>

                <p className="mt-1 text-xs leading-5 text-amber-900">
                  Não marque
                  matrícula, IPTU,
                  autos ou qualquer
                  outro documento
                  apenas porque ele é
                  normalmente utilizado
                  em uma avaliação.
                  Esta relação deve
                  corresponder ao que
                  realmente foi
                  examinado neste caso.
                </p>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {DOCUMENTOS_PADRAO.map(
                  (documento) => {
                    const marcado =
                      documentoEstaMarcado(
                        documentosExistentes,
                        documento.descricao,
                      );

                    return (
                      <label
                        key={
                          documento.campo
                        }
                        className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-slate-400"
                      >
                        <input
                          type="checkbox"
                          name={
                            documento.campo
                          }
                          defaultChecked={
                            marcado
                          }
                          className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-slate-950 focus:ring-slate-950"
                        />

                        <span>
                          <span className="block text-sm font-semibold text-slate-800">
                            {
                              documento.descricao
                            }
                          </span>

                          <span className="mt-1 block text-xs leading-5 text-slate-500">
                            {
                              documento.ajuda
                            }
                          </span>
                        </span>
                      </label>
                    );
                  },
                )}
              </div>

              <div className="mt-6">
                <AreaTexto
                  label="Outros documentos analisados"
                  name="outrosDocumentosAnalisados"
                  defaultValue={
                    outrosDocumentos
                  }
                  descricao="Informe somente documentos efetivamente analisados que não aparecem no checklist. Use uma linha para cada documento."
                  placeholder={`Ex.:
Laudo técnico anterior apresentado nos autos
Memorial descritivo fornecido pelo condomínio
Certidão municipal específica`}
                  rows={5}
                />
              </div>

              {documentosExistentes.length ===
              0 ? (
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-700">
                    Nenhum documento
                    está atualmente
                    registrado como
                    analisado.
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Isso é permitido.
                    Se a avaliação foi
                    realizada apenas
                    com os elementos
                    disponíveis na
                    vistoria e na
                    pesquisa de
                    mercado, não é
                    necessário inventar
                    documentação.
                  </p>
                </div>
              ) : null}
            </section>

            <section className="border-t border-slate-200 pt-8">
              <AreaTexto
                label="Observações processuais"
                name="observacoesProcessuais"
                defaultValue={
                  avaliacao
                    .dadosJudiciais
                    ?.observacoesProcessuais
                }
                placeholder="Registre informações processuais relevantes para a elaboração do PTAM judicial."
                rows={5}
              />
            </section>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-end">
              <Link
                href={`/avaliacoes/${avaliacao.id}`}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Cancelar
              </Link>

              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Salvar dados
                judiciais
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}