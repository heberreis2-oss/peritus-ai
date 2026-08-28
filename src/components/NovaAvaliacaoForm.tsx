"use client";

import {
  atualizarAvaliacao,
  criarAvaliacao,
  type AvaliacaoActionState,
} from "@/actions/avaliacoes";

import FormField from "@/components/ui/FormField";
import SelectInput from "@/components/ui/SelectInput";
import TextArea from "@/components/ui/TextArea";
import TextInput from "@/components/ui/TextInput";

import MetodoAvaliacaoFormulario, {
  type CalculoValorLocativoInitialData,
  type PesquisaLocacaoOption,
} from "./avaliacoes/metodos/MetodoAvaliacaoFormulario";

import type { CalculoEvolutivoInitialData } from "./avaliacoes/metodos/FormularioMetodoEvolutivo";

import type { CalculoQuantificacaoCustoInitialData } from "./FormularioMetodoQuantificacaoCusto";

import {
  metodoPermitidoParaImovel,
} from "@/lib/avaliacoes/metodosPermitidos";

import {
  executarEngineAvaliacao,
} from "@/lib/avaliacoes/engine";

import Link from "next/link";

import {
  useActionState,
  useMemo,
  useState,
} from "react";

type ClienteOption = {
  id: string;
  codigo: string;
  nome: string;
};

type ImovelOption = {
  id: string;
  codigo: string;
  titulo: string;
  tipo: string;
  logradouro: string | null;
  numero: string | null;
  bairro: string | null;
  cidade: string | null;
  clienteId: string | null;

  areaTerreno: unknown;
  areaConstruida: unknown;
  areaPrivativa: unknown;
};

export type AvaliacaoInitialData = {
  id: string;
  clienteId: string;
  imovelId: string;
  titulo: string;
  finalidade: string;
  naturezaTrabalho?: string;
  dataVistoria: string;
  dataReferencia: string;
  valorAvaliado: string;
  valorMetroQuadrado: string;
  metodoAvaliacao: string;
  grauFundamentacao: string;
  grauPrecisao: string;
  responsavelTecnico: string;
  registroProfissional: string;
  observacoes: string;
  status: string;
};

export type PesquisaEvolutivoOption = {
  id: string;
  codigo: string;
  titulo: string;
  tipologia: string | null;
  quantidadeElementos: number;
  valorUnitarioReferencia:
    number | null;
};

export type PesquisaInvolutivoOption = {
  id: string;
  codigo: string;
  titulo: string;
  tipologia: string | null;
  quantidadeElementos: number;
  valorUnitarioReferencia:
    number | null;
};

export type CalculoInvolutivoInitialData = {
  pesquisaMercadoId: string;
  areaComercializavel: string;
  valorUnitarioReferencia: string;
  receitaGeralVendas: string;
  custosUrbanizacao: string;
  custosConstrucao: string;
  despesasAdicionais: string;
  lucroEmpreendedor: string;
  valorAdotado: string;
  observacoes: string;
};

export type ProfissionalOption = {
  id: string;
  nome: string;
  titulo: string | null;
  creci: string | null;
  cnai: string | null;
};

type NovaAvaliacaoFormProps = {
  clientes: ClienteOption[];
  imoveis: ImovelOption[];
  profissionais?: ProfissionalOption[];

  modo?:
    | "novo"
    | "editar";

  initialData?:
    AvaliacaoInitialData;

  pesquisasEvolutivo?:
    PesquisaEvolutivoOption[];

  pesquisasInvolutivo?:
    PesquisaInvolutivoOption[];

  pesquisasLocacao?:
    PesquisaLocacaoOption[];

  calculoEvolutivoInicial?:
    CalculoEvolutivoInitialData;

  calculoInvolutivoInicial?:
    CalculoInvolutivoInitialData;

  calculoValorLocativoInicial?:
    CalculoValorLocativoInitialData;

  calculoQuantificacaoCustoInicial?:
    CalculoQuantificacaoCustoInitialData;
};

type FormDataState = {
  clienteId: string;
  imovelId: string;
  titulo: string;
  finalidade: string;
  naturezaTrabalho: string;
  dataVistoria: string;
  dataReferencia: string;
  valorAvaliado: string;
  valorMetroQuadrado: string;
  metodoAvaliacao: string;
  grauFundamentacao: string;
  grauPrecisao: string;
  responsavelTecnico: string;
  registroProfissional: string;
  observacoes: string;
  status: string;
};

const estadoInicialAction:
  AvaliacaoActionState = {
    sucesso: false,
    mensagem: "",
  };

const estadoInicialFormulario:
  FormDataState = {
    clienteId: "",
    imovelId: "",
    titulo: "",
    finalidade: "",
    naturezaTrabalho: "EXTRAJUDICIAL",
    dataVistoria: "",
    dataReferencia: "",
    valorAvaliado: "",
    valorMetroQuadrado: "",
    metodoAvaliacao: "",
    grauFundamentacao: "",
    grauPrecisao: "",
    responsavelTecnico: "",
    registroProfissional: "",
    observacoes: "",
    status: "RASCUNHO",
  };

const naturezasTrabalho = [
  {
    value: "EXTRAJUDICIAL",
    label: "Extrajudicial / Particular",
  },
  {
    value: "JUDICIAL",
    label: "Judicial",
  },
];

const finalidades = [
  {
    value: "COMPRA_VENDA",
    label: "Compra e venda",
  },
  {
    value: "LOCACAO",
    label: "Locação",
  },
  {
    value: "FINANCIAMENTO",
    label: "Financiamento",
  },
  {
    value: "GARANTIA",
    label: "Garantia",
  },
  {
    value: "INVENTARIO",
    label: "Inventário",
  },
  {
    value: "DESAPROPRIACAO",
    label: "Desapropriação",
  },
  {
    value: "OUTRA",
    label: "Outra",
  },
];

const grausFundamentacao = [
  {
    value: "Grau I",
    label: "Grau I",
  },
  {
    value: "Grau II",
    label: "Grau II",
  },
  {
    value: "Grau III",
    label: "Grau III",
  },
];

const grausPrecisao = [
  {
    value: "Grau I",
    label: "Grau I",
  },
  {
    value: "Grau II",
    label: "Grau II",
  },
  {
    value: "Grau III",
    label: "Grau III",
  },
];

const statusAvaliacao = [
  {
    value: "RASCUNHO",
    label: "Rascunho",
  },
  {
    value: "EM_ANDAMENTO",
    label: "Em andamento",
  },
  {
    value: "EM_REVISAO",
    label: "Em revisão",
  },
  {
    value: "CONCLUIDA",
    label: "Concluída",
  },
  {
    value: "CANCELADA",
    label: "Cancelada",
  },
];

function montarDescricaoImovel(
  imovel: ImovelOption,
) {
  const endereco = [
    imovel.logradouro,
    imovel.numero,
    imovel.bairro,
    imovel.cidade,
  ]
    .filter(Boolean)
    .join(", ");

  if (!endereco) {
    return `${imovel.codigo} — ${imovel.titulo}`;
  }

  return `${imovel.codigo} — ${imovel.titulo} — ${endereco}`;
}

function formatarDecimalHerdado(
  valor: unknown,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "";
  }

  const numero =
    Number(valor);

  if (
    !Number.isFinite(
      numero,
    )
  ) {
    return "";
  }

  return numero.toLocaleString(
    "pt-BR",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  );
}

function montarRegistroProfissional(
  profissional: ProfissionalOption,
) {
  return [
    profissional.creci
      ? `CRECI ${profissional.creci}`
      : null,
    profissional.cnai
      ? `CNAI ${profissional.cnai}`
      : null,
  ]
    .filter(Boolean)
    .join(" | ");
}

function MensagemErro({
  mensagens,
}: {
  mensagens?: string[];
}) {
  if (
    !mensagens?.length
  ) {
    return null;
  }

  return (
    <p className="mt-1 text-sm text-red-600">
      {mensagens[0]}
    </p>
  );
}

export default function NovaAvaliacaoForm({
  clientes,
  imoveis,
  profissionais = [],
  modo = "novo",
  initialData,

  pesquisasEvolutivo = [],
  pesquisasInvolutivo = [],
  pesquisasLocacao = [],

  calculoEvolutivoInicial,
  calculoInvolutivoInicial,
  calculoValorLocativoInicial,
  calculoQuantificacaoCustoInicial,
}: NovaAvaliacaoFormProps) {
  const [
    formData,
    setFormData,
  ] =
    useState<FormDataState>(
      initialData
        ? {
            clienteId:
              initialData.clienteId,

            imovelId:
              initialData.imovelId,

            titulo:
              initialData.titulo,

            finalidade:
              initialData.finalidade,

            naturezaTrabalho:
              initialData.naturezaTrabalho ??
              "EXTRAJUDICIAL",

            dataVistoria:
              initialData.dataVistoria,

            dataReferencia:
              initialData.dataReferencia,

            valorAvaliado:
              initialData.valorAvaliado,

            valorMetroQuadrado:
              initialData.valorMetroQuadrado,

            metodoAvaliacao:
              initialData.metodoAvaliacao,

            grauFundamentacao:
              initialData.grauFundamentacao,

            grauPrecisao:
              initialData.grauPrecisao,

            responsavelTecnico:
              initialData.responsavelTecnico,

            registroProfissional:
              initialData.registroProfissional,

            observacoes:
              initialData.observacoes,

            status:
              initialData.status,
          }
        : estadoInicialFormulario,
    );

  const profissionalInicial =
    initialData
      ? profissionais.find(
          (profissional) =>
            profissional.nome ===
            initialData.responsavelTecnico,
        )?.id ?? ""
      : "";

  const [
    profissionalSelecionadoId,
    setProfissionalSelecionadoId,
  ] = useState(profissionalInicial);

  const action =
    modo === "editar" &&
    initialData?.id
      ? atualizarAvaliacao.bind(
          null,
          initialData.id,
        )
      : criarAvaliacao;

  const [
    estado,
    formAction,
    pendente,
  ] = useActionState(
    action,
    estadoInicialAction,
  );

  const opcoesClientes =
    useMemo(
      () =>
        clientes.map(
          (cliente) => ({
            value:
              cliente.id,

            label:
              `${cliente.codigo} — ${cliente.nome}`,
          }),
        ),
      [clientes],
    );

  const opcoesProfissionais =
    useMemo(
      () =>
        profissionais.map(
          (profissional) => ({
            value: profissional.id,
            label: [
              profissional.nome,
              profissional.titulo,
              montarRegistroProfissional(
                profissional,
              ),
            ]
              .filter(Boolean)
              .join(" — "),
          }),
        ),
      [profissionais],
    );

  const profissionalSelecionado =
    useMemo(
      () =>
        profissionais.find(
          (profissional) =>
            profissional.id ===
            profissionalSelecionadoId,
        ) ?? null,
      [
        profissionalSelecionadoId,
        profissionais,
      ],
    );

  const imoveisFiltrados =
    useMemo(() => {
      if (
        !formData.clienteId
      ) {
        return imoveis;
      }

      return imoveis.filter(
        (imovel) =>
          !imovel.clienteId ||
          imovel.clienteId ===
            formData.clienteId,
      );
    }, [
      formData.clienteId,
      imoveis,
    ]);

  const opcoesImoveis =
    useMemo(
      () =>
        imoveisFiltrados.map(
          (imovel) => ({
            value:
              imovel.id,

            label:
              montarDescricaoImovel(
                imovel,
              ),
          }),
        ),
      [imoveisFiltrados],
    );

  const imovelSelecionado =
    useMemo(
      () =>
        imoveis.find(
          (imovel) =>
            imovel.id ===
            formData.imovelId,
        ) ?? null,
      [
        formData.imovelId,
        imoveis,
      ],
    );

  const areaTerrenoCadastrada =
    formatarDecimalHerdado(
      imovelSelecionado
        ?.areaTerreno,
    );

  const areaConstruidaCadastrada =
    formatarDecimalHerdado(
      imovelSelecionado
        ?.areaConstruida,
    );

  const areaPrivativaCadastrada =
    formatarDecimalHerdado(
      imovelSelecionado
        ?.areaPrivativa,
    );

  const resultadoEngine =
    useMemo(
      () =>
        executarEngineAvaliacao({
          tipoImovel:
            imovelSelecionado
              ?.tipo,

          finalidade:
            formData.finalidade,
        }),
      [
        imovelSelecionado
          ?.tipo,

        formData.finalidade,
      ],
    );

  const metodosDisponiveis =
    resultadoEngine
      .metodosPermitidos;

  const metodoRecomendado =
    metodosDisponiveis.find(
      (metodo) =>
        metodo.value ===
        resultadoEngine
          .metodoRecomendado,
    ) ?? null;

  function atualizarCampo<
    K extends keyof FormDataState,
  >(
    campo: K,
    valor: FormDataState[K],
  ) {
    setFormData(
      (dadosAtuais) => ({
        ...dadosAtuais,

        [campo]:
          valor,
      }),
    );
  }

  function alterarProfissional(
    valor: string,
  ) {
    setProfissionalSelecionadoId(
      valor,
    );

    const profissional =
      profissionais.find(
        (item) =>
          item.id === valor,
      );

    setFormData(
      (dadosAtuais) => ({
        ...dadosAtuais,
        responsavelTecnico:
          profissional?.nome ?? "",
        registroProfissional:
          profissional
            ? montarRegistroProfissional(
                profissional,
              )
            : "",
      }),
    );
  }

  function alterarCliente(
    valor: string,
  ) {
    setFormData(
      (dadosAtuais) => {
        const imovelSelecionadoAtual =
          imoveis.find(
            (imovel) =>
              imovel.id ===
              dadosAtuais
                .imovelId,
          );

        const deveLimparImovel =
          imovelSelecionadoAtual
            ?.clienteId &&
          imovelSelecionadoAtual
            .clienteId !==
            valor;

        return {
          ...dadosAtuais,

          clienteId:
            valor,

          imovelId:
            deveLimparImovel
              ? ""
              : dadosAtuais
                  .imovelId,

          metodoAvaliacao:
            deveLimparImovel
              ? ""
              : dadosAtuais
                  .metodoAvaliacao,
        };
      },
    );
  }

  function alterarImovel(
    valor: string,
  ) {
    setFormData(
      (dadosAtuais) => {
        const novoImovel =
          imoveis.find(
            (imovel) =>
              imovel.id ===
              valor,
          );

        const metodoAtualPermitido =
          metodoPermitidoParaImovel(
            novoImovel?.tipo,
            dadosAtuais
              .metodoAvaliacao,
          );

        return {
          ...dadosAtuais,

          imovelId:
            valor,

          metodoAvaliacao:
            metodoAtualPermitido
              ? dadosAtuais
                  .metodoAvaliacao
              : "",
        };
      },
    );
  }

  const hrefCancelar =
    modo === "editar" &&
    initialData?.id
      ? `/avaliacoes/${initialData.id}`
      : "/avaliacoes";

  const retornoAvaliacao =
    modo === "editar" &&
    initialData?.id
      ? `/avaliacoes/${initialData.id}/editar`
      : "/avaliacoes/novo";

  const novoClienteUrl =
    `/clientes/novo?returnTo=${encodeURIComponent(
      retornoAvaliacao,
    )}`;

  const novoImovelUrl =
    formData.clienteId
      ? `/imoveis/novo?clienteId=${encodeURIComponent(
          formData.clienteId,
        )}&returnTo=${encodeURIComponent(
          retornoAvaliacao,
        )}`
      : "";

  return (
    <>
      <form
        action={
          formAction
        }
        className="space-y-6"
      >
        {estado.mensagem &&
        !estado.sucesso ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {
              estado.mensagem
            }
          </div>
        ) : null}

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Identificação da
            avaliação
          </h3>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <FormField
                label="Título da avaliação"
                htmlFor="titulo"
                required
              >
                <TextInput
                  id="titulo"
                  name="titulo"
                  value={
                    formData.titulo
                  }
                  onChange={(
                    valor,
                  ) =>
                    atualizarCampo(
                      "titulo",
                      valor,
                    )
                  }
                  placeholder="Ex.: Avaliação mercadológica do imóvel residencial"
                  required
                />
              </FormField>

              <MensagemErro
                mensagens={
                  estado.erros
                    ?.titulo
                }
              />
            </div>

            <div>
              <FormField
                label="Cliente"
                htmlFor="clienteId"
              >
                <SelectInput
                  id="clienteId"
                  name="clienteId"
                  value={
                    formData
                      .clienteId
                  }
                  onChange={
                    alterarCliente
                  }
                  options={
                    opcoesClientes
                  }
                  placeholder="Selecione o cliente"
                />
              </FormField>

              <MensagemErro
                mensagens={
                  estado.erros
                    ?.clienteId
                }
              />

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-500">
                  Não encontrou o
                  cliente?
                </p>

                <Link
                  href={
                    novoClienteUrl
                  }
                  className="text-xs font-semibold text-blue-700 transition hover:text-blue-900 hover:underline"
                >
                  + Cadastrar novo
                  cliente
                </Link>
              </div>
            </div>

            <div>
              <FormField
                label="Imóvel"
                htmlFor="imovelId"
              >
                <SelectInput
                  id="imovelId"
                  name="imovelId"
                  value={
                    formData
                      .imovelId
                  }
                  onChange={
                    alterarImovel
                  }
                  options={
                    opcoesImoveis
                  }
                  placeholder="Selecione o imóvel"
                />
              </FormField>

              <MensagemErro
                mensagens={
                  estado.erros
                    ?.imovelId
                }
              />

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-500">
                  {formData
                    .clienteId
                    ? imoveisFiltrados.length >
                      0
                      ? "Precisa cadastrar outro imóvel?"
                      : "Nenhum imóvel disponível para este cliente."
                    : "Selecione um cliente antes de cadastrar o imóvel."}
                </p>

                {formData
                  .clienteId ? (
                  <Link
                    href={
                      novoImovelUrl
                    }
                    className="text-xs font-semibold text-blue-700 transition hover:text-blue-900 hover:underline"
                  >
                    + Cadastrar novo
                    imóvel
                  </Link>
                ) : (
                  <span className="cursor-not-allowed text-xs font-semibold text-slate-400">
                    + Cadastrar novo
                    imóvel
                  </span>
                )}
              </div>
            </div>

            <div>
              <FormField
                label="Natureza do trabalho"
                htmlFor="naturezaTrabalho"
                required
              >
                <SelectInput
                  id="naturezaTrabalho"
                  name="naturezaTrabalho"
                  value={
                    formData
                      .naturezaTrabalho
                  }
                  onChange={(
                    valor,
                  ) =>
                    atualizarCampo(
                      "naturezaTrabalho",
                      valor,
                    )
                  }
                  options={
                    naturezasTrabalho
                  }
                  required
                />
              </FormField>

              <MensagemErro
                mensagens={
                  estado.erros
                    ?.naturezaTrabalho
                }
              />

              <p className="mt-2 text-xs text-slate-500">
                Selecione Judicial para
                habilitar o fluxo próprio
                de PTAM judicial.
              </p>
            </div>

            <div>
              <FormField
                label="Finalidade"
                htmlFor="finalidade"
                required
              >
                <SelectInput
                  id="finalidade"
                  name="finalidade"
                  value={
                    formData
                      .finalidade
                  }
                  onChange={(
                    valor,
                  ) =>
                    atualizarCampo(
                      "finalidade",
                      valor,
                    )
                  }
                  options={
                    finalidades
                  }
                  placeholder="Selecione a finalidade"
                  required
                />
              </FormField>

              <MensagemErro
                mensagens={
                  estado.erros
                    ?.finalidade
                }
              />
            </div>

            <div>
              <FormField
                label="Status"
                htmlFor="status"
                required
              >
                <SelectInput
                  id="status"
                  name="status"
                  value={
                    formData.status
                  }
                  onChange={(
                    valor,
                  ) =>
                    atualizarCampo(
                      "status",
                      valor,
                    )
                  }
                  options={
                    statusAvaliacao
                  }
                  required
                />
              </FormField>

              <MensagemErro
                mensagens={
                  estado.erros
                    ?.status
                }
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            {modo === "editar"
              ? "Datas e valores"
              : "Datas da avaliação"}
          </h3>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <FormField
                label="Data da vistoria"
                htmlFor="dataVistoria"
              >
                <TextInput
                  id="dataVistoria"
                  name="dataVistoria"
                  type="date"
                  value={
                    formData
                      .dataVistoria
                  }
                  onChange={(
                    valor,
                  ) =>
                    atualizarCampo(
                      "dataVistoria",
                      valor,
                    )
                  }
                />
              </FormField>

              <MensagemErro
                mensagens={
                  estado.erros
                    ?.dataVistoria
                }
              />
            </div>

            <div>
              <FormField
                label="Data de referência"
                htmlFor="dataReferencia"
              >
                <TextInput
                  id="dataReferencia"
                  name="dataReferencia"
                  type="date"
                  value={
                    formData
                      .dataReferencia
                  }
                  onChange={(
                    valor,
                  ) =>
                    atualizarCampo(
                      "dataReferencia",
                      valor,
                    )
                  }
                />
              </FormField>

              <MensagemErro
                mensagens={
                  estado.erros
                    ?.dataReferencia
                }
              />
            </div>

            {modo ===
            "editar" ? (
              <>
                <div>
                  <FormField
                    label="Valor avaliado"
                    htmlFor="valorAvaliado"
                  >
                    <TextInput
                      id="valorAvaliado"
                      name="valorAvaliado"
                      value={
                        formData
                          .valorAvaliado
                      }
                      onChange={(
                        valor,
                      ) =>
                        atualizarCampo(
                          "valorAvaliado",
                          valor,
                        )
                      }
                      placeholder="Ex.: 450.000,00"
                    />
                  </FormField>

                  <MensagemErro
                    mensagens={
                      estado.erros
                        ?.valorAvaliado
                    }
                  />
                </div>

                <div>
                  <FormField
                    label="Valor por metro quadrado"
                    htmlFor="valorMetroQuadrado"
                  >
                    <TextInput
                      id="valorMetroQuadrado"
                      name="valorMetroQuadrado"
                      value={
                        formData
                          .valorMetroQuadrado
                      }
                      onChange={(
                        valor,
                      ) =>
                        atualizarCampo(
                          "valorMetroQuadrado",
                          valor,
                        )
                      }
                      placeholder="Ex.: 5.500,00"
                    />
                  </FormField>

                  <MensagemErro
                    mensagens={
                      estado.erros
                        ?.valorMetroQuadrado
                    }
                  />
                </div>
              </>
            ) : (
              <>
                <input
                  type="hidden"
                  name="valorAvaliado"
                  value=""
                />

                <input
                  type="hidden"
                  name="valorMetroQuadrado"
                  value=""
                />
              </>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Dados técnicos
          </h3>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <FormField
                label="Método de avaliação"
                htmlFor="metodoAvaliacao"
              >
                <SelectInput
                  id="metodoAvaliacao"
                  name="metodoAvaliacao"
                  value={
                    formData
                      .metodoAvaliacao
                  }
                  onChange={(
                    valor,
                  ) =>
                    atualizarCampo(
                      "metodoAvaliacao",
                      valor,
                    )
                  }
                  options={
                    metodosDisponiveis
                  }
                  placeholder={
                    imovelSelecionado
                      ? "Selecione o método"
                      : "Selecione primeiro o imóvel"
                  }
                />
              </FormField>

              <MensagemErro
                mensagens={
                  estado.erros
                    ?.metodoAvaliacao
                }
              />

              {imovelSelecionado ? (
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                    Dados herdados do
                    imóvel
                  </p>

                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        Área do terreno
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {areaTerrenoCadastrada
                          ? `${areaTerrenoCadastrada} m²`
                          : "Não informada"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Área construída
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {areaConstruidaCadastrada
                          ? `${areaConstruidaCadastrada} m²`
                          : "Não informada"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Área privativa
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {areaPrivativaCadastrada
                          ? `${areaPrivativaCadastrada} m²`
                          : "Não informada"}
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              {imovelSelecionado ? (
                <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                    Método recomendado
                  </p>

                  <p className="mt-1 text-sm font-semibold text-blue-950">
                    {metodoRecomendado
                      ?.label ??
                      "Nenhum método recomendado"}
                  </p>

                  {resultadoEngine
                    .justificativa ? (
                    <p className="mt-2 text-xs leading-5 text-blue-900">
                      {
                        resultadoEngine
                          .justificativa
                      }
                    </p>
                  ) : null}

                  <p className="mt-2 text-xs text-slate-600">
                    O perito pode
                    selecionar outra
                    opção compatível
                    quando houver
                    justificativa
                    técnica.
                  </p>
                </div>
              ) : null}
            </div>

            {modo === "novo" ? (
              <>
                <input
                  type="hidden"
                  name="grauFundamentacao"
                  value=""
                />

                <input
                  type="hidden"
                  name="grauPrecisao"
                  value=""
                />

                <div>
                  <FormField
                    label="Grau de fundamentação"
                    htmlFor="grauFundamentacaoInformativo"
                  >
                    <div
                      id="grauFundamentacaoInformativo"
                      className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
                    >
                      <p className="text-sm font-semibold text-slate-800">
                        A determinar ao final do tratamento técnico
                      </p>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        O grau não é definido na abertura da avaliação. Ele deve ser apurado após a aplicação do método e a verificação dos requisitos técnicos pertinentes.
                      </p>
                    </div>
                  </FormField>
                </div>

                <div>
                  <FormField
                    label="Grau de precisão"
                    htmlFor="grauPrecisaoInformativo"
                  >
                    <div
                      id="grauPrecisaoInformativo"
                      className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
                    >
                      <p className="text-sm font-semibold text-slate-800">
                        A determinar ao final do tratamento técnico
                      </p>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        O grau de precisão depende dos resultados obtidos e não é declarado antecipadamente na criação da avaliação.
                      </p>
                    </div>
                  </FormField>
                </div>
              </>
            ) : (
              <>
                <div>
                  <FormField
                    label="Grau de fundamentação"
                    htmlFor="grauFundamentacao"
                  >
                    <SelectInput
                      id="grauFundamentacao"
                      name="grauFundamentacao"
                      value={
                        formData
                          .grauFundamentacao
                      }
                      onChange={(
                        valor,
                      ) =>
                        atualizarCampo(
                          "grauFundamentacao",
                          valor,
                        )
                      }
                      options={
                        grausFundamentacao
                      }
                      placeholder="Selecione o grau"
                    />
                  </FormField>

                  <MensagemErro
                    mensagens={
                      estado.erros
                        ?.grauFundamentacao
                    }
                  />
                </div>

                <div>
                  <FormField
                    label="Grau de precisão"
                    htmlFor="grauPrecisao"
                  >
                    <SelectInput
                      id="grauPrecisao"
                      name="grauPrecisao"
                      value={
                        formData
                          .grauPrecisao
                      }
                      onChange={(
                        valor,
                      ) =>
                        atualizarCampo(
                          "grauPrecisao",
                          valor,
                        )
                      }
                      options={
                        grausPrecisao
                      }
                      placeholder="Selecione o grau"
                    />
                  </FormField>

                  <MensagemErro
                    mensagens={
                      estado.erros
                        ?.grauPrecisao
                    }
                  />
                </div>
              </>
            )}

            <div className="sm:col-span-2">
              <FormField
                label="Responsável técnico"
                htmlFor="profissionalId"
              >
                <SelectInput
                  id="profissionalId"
                  name="profissionalId"
                  value={
                    profissionalSelecionadoId
                  }
                  onChange={
                    alterarProfissional
                  }
                  options={
                    opcoesProfissionais
                  }
                  placeholder={
                    profissionais.length
                      ? "Selecione o profissional"
                      : "Nenhum profissional cadastrado"
                  }
                />
              </FormField>

              <input
                type="hidden"
                name="responsavelTecnico"
                value={
                  formData.responsavelTecnico
                }
              />

              <input
                type="hidden"
                name="registroProfissional"
                value={
                  formData.registroProfissional
                }
              />

              {profissionalSelecionado ? (
                <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                    Dados profissionais
                  </p>

                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-emerald-700">
                        Profissional
                      </p>
                      <p className="mt-1 text-sm font-semibold text-emerald-950">
                        {profissionalSelecionado.nome}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-emerald-700">
                        Qualificação
                      </p>
                      <p className="mt-1 text-sm font-semibold text-emerald-950">
                        {profissionalSelecionado.titulo ||
                          "Não informada"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-emerald-700">
                        Registros
                      </p>
                      <p className="mt-1 text-sm font-semibold text-emerald-950">
                        {montarRegistroProfissional(
                          profissionalSelecionado,
                        ) || "Não informados"}
                      </p>
                    </div>
                  </div>
                </div>
              ) : profissionais.length === 0 ? (
                <p className="mt-2 text-xs leading-5 text-amber-700">
                  Cadastre primeiro um profissional em
                  /profissionais para preencher automaticamente
                  o responsável técnico, CRECI e CNAI.
                </p>
              ) : null}

              <MensagemErro
                mensagens={
                  estado.erros
                    ?.responsavelTecnico
                }
              />

              <MensagemErro
                mensagens={
                  estado.erros
                    ?.registroProfissional
                }
              />
            </div>

            <div className="sm:col-span-2">
              <FormField
                label="Observações"
                htmlFor="observacoes"
              >
                <TextArea
                  id="observacoes"
                  name="observacoes"
                  value={
                    formData
                      .observacoes
                  }
                  onChange={(
                    valor,
                  ) =>
                    atualizarCampo(
                      "observacoes",
                      valor,
                    )
                  }
                  placeholder="Informações adicionais sobre a avaliação..."
                  rows={5}
                />
              </FormField>

              <MensagemErro
                mensagens={
                  estado.erros
                    ?.observacoes
                }
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            href={
              hrefCancelar
            }
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Cancelar
          </Link>

          <button
            type="submit"
            disabled={
              pendente
            }
            className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pendente
              ? modo ===
                "editar"
                ? "Atualizando..."
                : "Salvando..."
              : modo ===
                  "editar"
                ? "Atualizar avaliação"
                : "Salvar avaliação"}
          </button>
        </div>
      </form>

      <MetodoAvaliacaoFormulario
        metodo={
          formData.metodoAvaliacao
        }
        finalidade={
          formData.finalidade
        }
        modo={modo}
        avaliacaoId={
          initialData?.id
        }
        pesquisasEvolutivo={
          pesquisasEvolutivo
        }
        pesquisasInvolutivo={
          pesquisasInvolutivo
        }
        pesquisasLocacao={
          pesquisasLocacao
        }
        calculoEvolutivoInicial={
          calculoEvolutivoInicial
        }
        calculoInvolutivoInicial={
          calculoInvolutivoInicial
        }
        calculoValorLocativoInicial={
          calculoValorLocativoInicial
        }
        calculoQuantificacaoCustoInicial={
          calculoQuantificacaoCustoInicial
        }
        areaTerrenoCadastrada={
          areaTerrenoCadastrada
        }
        areaConstruidaCadastrada={
          areaConstruidaCadastrada
        }
        areaPrivativaCadastrada={
          areaPrivativaCadastrada
        }
      />
    </>
  );
}