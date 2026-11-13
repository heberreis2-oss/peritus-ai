"use client";

import {
  atualizarAmostraMercado,
  criarAmostraMercado,
  type AmostraMercadoActionState,
} from "@/actions/amostraMercado";

import Link from "next/link";

import {
  useActionState,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useFormStatus } from "react-dom";

export type AmostraFormValores = {
  fonte?: string;
  codigoFonte?: string;
  situacaoFonte?: string;
  dataVerificacaoFonte?: string;
  dataColeta?: string;

  endereco?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;

  tipoImovel?: string;

  quartos?: string;
  suites?: string;
  banheiros?: string;
  vagas?: string;

  area?: string;
  areaTerreno?: string;
  areaConstruida?: string;
  valorOferta?: string;
  valorMetroQuadrado?: string;

  fatorOferta?: string;

  valorHomogeneizado?: string;

  link?: string;
  telefoneContato?: string;
  papelComparativo?: string;
  decisaoUso?: string;
  motivoExclusao?: string;
  analiseComparativa?: string;

  observacoes?: string;
};

type AmostraFormProps = {
  avaliacaoId: string;
  pesquisaId: string;

  modo?: "criar" | "editar";

  amostraId?: string;

  valoresIniciais?: AmostraFormValores;

  diferencasTratamento?: Array<{
    campo: string;
    rotulo: string;
    avaliando: string;
    amostra: string;
  }>;
};

function gerarSugestaoTratamento(
  diferencas: NonNullable<AmostraFormProps["diferencasTratamento"]>,
): string {
  const descricao = diferencas
    .map(
      (item) =>
        `${item.rotulo.toLowerCase()} (${item.amostra} na amostra e ${item.avaliando} no imóvel avaliando)`,
    )
    .join(", ");

  return `A amostra apresenta diferenças em relação ao imóvel avaliando quanto a ${descricao}. Não foram aplicados ajustes isolados para essas características por ausência de coeficientes mercadológicos específicos, confiáveis e verificáveis para a região e a data da pesquisa. As diferenças permanecem registradas e serão consideradas na análise comparativa, na dispersão dos valores unitários e no tratamento estatístico do conjunto amostral.`;
}

const estadoInicial: AmostraMercadoActionState = {
  sucesso: false,
  mensagem: "",
};

const tiposImovel = [
  {
    value: "APARTAMENTO",
    label: "Apartamento",
  },

  {
    value: "CASA",
    label: "Casa",
  },

  {
    value: "SOBRADO",
    label: "Sobrado",
  },

  {
    value: "TERRENO",
    label: "Terreno",
  },

  {
    value: "SALA_COMERCIAL",
    label: "Sala comercial",
  },

  {
    value: "LOJA",
    label: "Loja",
  },

  {
    value: "GALPAO",
    label: "Galpão",
  },

  {
    value: "PREDIO",
    label: "Prédio",
  },

  {
    value: "RURAL",
    label: "Rural",
  },

  {
    value: "OUTRO",
    label: "Outro",
  },
] as const;

function BotaoSalvar({
  modo,
}: {
  modo: "criar" | "editar";
}) {
  const { pending } =
    useFormStatus();

  const textoNormal =
    modo === "editar"
      ? "Atualizar amostra"
      : "Salvar amostra";

  const textoPendente =
    modo === "editar"
      ? "Atualizando..."
      : "Salvando...";

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-11 items-center justify-center rounded-lg bg-blue-700 px-6 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending
        ? textoPendente
        : textoNormal}
    </button>
  );
}

function MensagemErro({
  mensagens,
}: {
  mensagens?: string[];
}) {
  if (!mensagens?.length) {
    return null;
  }

  return (
    <p className="mt-1 text-sm text-red-600">
      {mensagens[0]}
    </p>
  );
}

function converterNumeroBrasileiro(
  valor: string,
) {
  if (!valor.trim()) {
    return null;
  }

  const normalizado =
    valor
      .trim()
      .replace(/\s/g, "")
      .replace(/\./g, "")
      .replace(",", ".");

  const numero =
    Number(normalizado);

  return Number.isFinite(numero)
    ? numero
    : null;
}

function formatarNumeroBrasileiro(
  valor: number,
) {
  return new Intl.NumberFormat(
    "pt-BR",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  ).format(valor);
}

export default function AmostraForm({
  avaliacaoId,
  pesquisaId,

  modo = "criar",

  amostraId,

  valoresIniciais = {},
  diferencasTratamento = [],
}: AmostraFormProps) {
  const action =
    useMemo(() => {
      if (
        modo === "editar" &&
        amostraId
      ) {
        return atualizarAmostraMercado.bind(
          null,
          amostraId,
        );
      }

      return criarAmostraMercado;
    }, [
      amostraId,
      modo,
    ]);

  const [
    estado,
    formAction,
  ] = useActionState(
    action,
    {
      ...estadoInicial,

      valores:
        valoresIniciais,
    },
  );

  const [
    observacoes,
    setObservacoes,
  ] = useState(
    estado.valores?.observacoes ??
      valoresIniciais.observacoes ??
      "",
  );

  const [
    area,
    setArea,
  ] = useState(
    estado.valores?.area ??
      valoresIniciais.area ??
      "",
  );

  const [
    valorOferta,
    setValorOferta,
  ] = useState(
    estado.valores
      ?.valorOferta ??
      valoresIniciais
        .valorOferta ??
      "",
  );

  const [
    valorMetroQuadrado,
    setValorMetroQuadrado,
  ] = useState(
    estado.valores
      ?.valorMetroQuadrado ??
      valoresIniciais
        .valorMetroQuadrado ??
      "",
  );

  const [
    fatorOferta,
    setFatorOferta,
  ] = useState(
    estado.valores
      ?.fatorOferta ??
      valoresIniciais
        .fatorOferta ??
      "",
  );

  const [
    valorHomogeneizado,
    setValorHomogeneizado,
  ] = useState(
    estado.valores
      ?.valorHomogeneizado ??
      valoresIniciais
        .valorHomogeneizado ??
      "",
  );

  /*
   * =========================================================
   * VALOR UNITÁRIO
   * =========================================================
   *
   * Valor por m² =
   * Valor da oferta ÷ área
   */
  useEffect(() => {
    const areaNumero =
      converterNumeroBrasileiro(
        area,
      );

    const valorOfertaNumero =
      converterNumeroBrasileiro(
        valorOferta,
      );

    if (
      areaNumero === null ||
      valorOfertaNumero ===
        null ||
      areaNumero <= 0
    ) {
      setValorMetroQuadrado(
        "",
      );

      return;
    }

    setValorMetroQuadrado(
      formatarNumeroBrasileiro(
        valorOfertaNumero /
          areaNumero,
      ),
    );
  }, [
    area,
    valorOferta,
  ]);

  /*
   * =========================================================
   * PRÉVIA DA HOMOGENEIZAÇÃO
   * =========================================================
   *
   * Nesta tela é exibida:
   *
   * valor unitário × fator de oferta
   *
   * Os fatores adicionais cadastrados
   * depois no módulo de homogeneização
   * também fazem parte do cálculo final.
   */
  useEffect(() => {
    const valorMetro =
      converterNumeroBrasileiro(
        valorMetroQuadrado,
      );

    const fator =
      converterNumeroBrasileiro(
        fatorOferta,
      );

    if (
      valorMetro === null ||
      fator === null
    ) {
      setValorHomogeneizado(
        "",
      );

      return;
    }

    setValorHomogeneizado(
      formatarNumeroBrasileiro(
        valorMetro * fator,
      ),
    );
  }, [
    valorMetroQuadrado,
    fatorOferta,
  ]);

  const voltarUrl =
    `/avaliacoes/${avaliacaoId}` +
    `/pesquisas/${pesquisaId}`;

  return (
    <form
      action={formAction}
      className="space-y-6"
    >
      <input
        type="hidden"
        name="avaliacaoId"
        value={avaliacaoId}
      />

      <input
        type="hidden"
        name="pesquisaId"
        value={pesquisaId}
      />

      {estado.mensagem ? (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            estado.sucesso
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {estado.mensagem}
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Identificação da
            amostra
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Informe a fonte e os
            dados principais do imóvel
            pesquisado.
          </p>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="fonte"
              className="block text-sm font-medium text-slate-700"
            >
              Fonte
            </label>

            <input
              id="fonte"
              name="fonte"
              type="text"
              defaultValue={
                estado.valores
                  ?.fonte ??
                valoresIniciais
                  .fonte ??
                ""
              }
              placeholder="Ex.: imobiliária, corretor ou portal"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.fonte
              }
            />
          </div>

          <div>
            <label htmlFor="codigoFonte" className="block text-sm font-medium text-slate-700">
              Código ou referência do anúncio
            </label>
            <input
              id="codigoFonte"
              name="codigoFonte"
              type="text"
              defaultValue={estado.valores?.codigoFonte ?? valoresIniciais.codigoFonte ?? ""}
              placeholder="Ex.: CA231, ref. 00000563"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
            <MensagemErro mensagens={estado.erros?.codigoFonte} />
          </div>

          <div>
            <label htmlFor="situacaoFonte" className="block text-sm font-medium text-slate-700">
              Situação verificada da fonte
            </label>
            <select
              id="situacaoFonte"
              name="situacaoFonte"
              defaultValue={estado.valores?.situacaoFonte ?? valoresIniciais.situacaoFonte ?? ""}
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Selecione</option>
              <option value="OFERTA_ATIVA">Oferta ativa</option>
              <option value="TRANSACAO_CONFIRMADA">Transação confirmada</option>
              <option value="INDISPONIVEL">Anúncio vendido ou indisponível</option>
              <option value="SEM_PRECO_CONFIRMADO">Preço não confirmado</option>
              <option value="NAO_CONFIRMADA">Disponibilidade não confirmada</option>
            </select>
            <MensagemErro mensagens={estado.erros?.situacaoFonte} />
          </div>

          <div>
            <label htmlFor="decisaoUso" className="block text-sm font-medium text-slate-700">Uso desta fonte na avaliação</label>
            <select id="decisaoUso" name="decisaoUso" defaultValue={estado.valores?.decisaoUso ?? valoresIniciais.decisaoUso ?? "ADOTADA"} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100">
              <option value="ADOTADA">Adotada na amostra principal</option>
              <option value="APOIO">Apoio ou contraste qualitativo</option>
              <option value="DESCARTADA">Examinada, mas descartada</option>
            </select>
            <MensagemErro mensagens={estado.erros?.decisaoUso} />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="papelComparativo" className="block text-sm font-medium text-slate-700">Papel da referência na análise</label>
            <input id="papelComparativo" name="papelComparativo" defaultValue={estado.valores?.papelComparativo ?? valoresIniciais.papelComparativo ?? ""} placeholder="Ex.: referência territorial, contraste de conservação ou comparável principal" className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
            <MensagemErro mensagens={estado.erros?.papelComparativo} />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="motivoExclusao" className="block text-sm font-medium text-slate-700">Motivo de descarte ou limitação da fonte</label>
            <textarea id="motivoExclusao" name="motivoExclusao" rows={3} defaultValue={estado.valores?.motivoExclusao ?? valoresIniciais.motivoExclusao ?? ""} placeholder="Obrigatório quando a fonte for descartada; útil também para registrar indisponibilidade, duplicidade ou preço não confirmado." className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
            <MensagemErro mensagens={estado.erros?.motivoExclusao} />
          </div>

          <div>
            <label htmlFor="dataVerificacaoFonte" className="block text-sm font-medium text-slate-700">
              Data de verificação da fonte
            </label>
            <input
              id="dataVerificacaoFonte"
              name="dataVerificacaoFonte"
              type="date"
              defaultValue={estado.valores?.dataVerificacaoFonte ?? valoresIniciais.dataVerificacaoFonte ?? ""}
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
            <MensagemErro mensagens={estado.erros?.dataVerificacaoFonte} />
          </div>

          <div>
            <label
              htmlFor="dataColeta"
              className="block text-sm font-medium text-slate-700"
            >
              Data da coleta
            </label>

            <input
              id="dataColeta"
              name="dataColeta"
              type="date"
              defaultValue={
                estado.valores
                  ?.dataColeta ??
                valoresIniciais
                  .dataColeta ??
                ""
              }
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.dataColeta
              }
            />
          </div>

          <div>
            <label
              htmlFor="tipoImovel"
              className="block text-sm font-medium text-slate-700"
            >
              Tipo de imóvel
            </label>

            <select
              id="tipoImovel"
              name="tipoImovel"
              defaultValue={
                estado.valores
                  ?.tipoImovel ??
                valoresIniciais
                  .tipoImovel ??
                ""
              }
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">
                Selecione
              </option>

              {tiposImovel.map(
                (tipo) => (
                  <option
                    key={
                      tipo.value
                    }
                    value={
                      tipo.value
                    }
                  >
                    {tipo.label}
                  </option>
                ),
              )}
            </select>

            <MensagemErro
              mensagens={
                estado.erros
                  ?.tipoImovel
              }
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="link"
              className="block text-sm font-medium text-slate-700"
            >
              Link do anúncio
            </label>

            <input
              id="link"
              name="link"
              type="url"
              defaultValue={
                estado.valores
                  ?.link ??
                valoresIniciais
                  .link ??
                ""
              }
              placeholder="https://..."
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.link
              }
            />
          </div>

          <div>
            <label
              htmlFor="telefoneContato"
              className="block text-sm font-medium text-slate-700"
            >
              Telefone de
              contato
            </label>

            <input
              id="telefoneContato"
              name="telefoneContato"
              type="text"
              defaultValue={
                estado.valores
                  ?.telefoneContato ??
                valoresIniciais
                  .telefoneContato ??
                ""
              }
              placeholder="(00) 00000-0000"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.telefoneContato
              }
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Localização
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Informe onde o imóvel
            utilizado como elemento
            comparável está localizado.
          </p>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="endereco"
              className="block text-sm font-medium text-slate-700"
            >
              Endereço
            </label>

            <input
              id="endereco"
              name="endereco"
              type="text"
              defaultValue={
                estado.valores
                  ?.endereco ??
                valoresIniciais
                  .endereco ??
                ""
              }
              placeholder="Rua, avenida, número e complemento"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.endereco
              }
            />
          </div>

          <div>
            <label
              htmlFor="bairro"
              className="block text-sm font-medium text-slate-700"
            >
              Bairro
            </label>

            <input
              id="bairro"
              name="bairro"
              type="text"
              defaultValue={
                estado.valores
                  ?.bairro ??
                valoresIniciais
                  .bairro ??
                ""
              }
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.bairro
              }
            />
          </div>

          <div>
            <label
              htmlFor="cidade"
              className="block text-sm font-medium text-slate-700"
            >
              Cidade
            </label>

            <input
              id="cidade"
              name="cidade"
              type="text"
              defaultValue={
                estado.valores
                  ?.cidade ??
                valoresIniciais
                  .cidade ??
                ""
              }
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.cidade
              }
            />
          </div>

          <div>
            <label
              htmlFor="estado"
              className="block text-sm font-medium text-slate-700"
            >
              Estado
            </label>

            <input
              id="estado"
              name="estado"
              type="text"
              maxLength={2}
              defaultValue={
                estado.valores
                  ?.estado ??
                valoresIniciais
                  .estado ??
                ""
              }
              placeholder="PR"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm uppercase text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100 sm:max-w-32"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.estado
              }
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Características do
            comparável
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Registre somente
            características
            efetivamente verificadas
            na fonte da amostra.
          </p>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="quartos"
              className="block text-sm font-medium text-slate-700"
            >
              Quartos
            </label>

            <input
              id="quartos"
              name="quartos"
              type="number"
              min={0}
              step={1}
              defaultValue={
                estado.valores
                  ?.quartos ??
                valoresIniciais
                  .quartos ??
                ""
              }
              placeholder="0"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.quartos
              }
            />
          </div>

          <div>
            <label
              htmlFor="suites"
              className="block text-sm font-medium text-slate-700"
            >
              Suítes
            </label>

            <input
              id="suites"
              name="suites"
              type="number"
              min={0}
              step={1}
              defaultValue={
                estado.valores
                  ?.suites ??
                valoresIniciais
                  .suites ??
                ""
              }
              placeholder="0"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.suites
              }
            />
          </div>

          <div>
            <label
              htmlFor="banheiros"
              className="block text-sm font-medium text-slate-700"
            >
              Banheiros
            </label>

            <input
              id="banheiros"
              name="banheiros"
              type="number"
              min={0}
              step={1}
              defaultValue={
                estado.valores
                  ?.banheiros ??
                valoresIniciais
                  .banheiros ??
                ""
              }
              placeholder="0"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.banheiros
              }
            />
          </div>

          <div>
            <label
              htmlFor="vagas"
              className="block text-sm font-medium text-slate-700"
            >
              Vagas
            </label>

            <input
              id="vagas"
              name="vagas"
              type="number"
              min={0}
              step={1}
              defaultValue={
                estado.valores
                  ?.vagas ??
                valoresIniciais
                  .vagas ??
                ""
              }
              placeholder="0"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.vagas
              }
            />
          </div>
        </div>

        <p className="mt-4 text-xs leading-5 text-slate-500">
          Se determinada
          característica não se
          aplicar à tipologia ou não
          estiver disponível na
          fonte, deixe o campo em
          branco. Não estime dados
          apenas para completar a
          amostra.
        </p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Dados de mercado
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Informe área, valor de
            oferta e os parâmetros
            utilizados no tratamento
            da amostra.
          </p>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="areaTerreno" className="block text-sm font-medium text-slate-700">Área do terreno (m²)</label>
            <input id="areaTerreno" name="areaTerreno" inputMode="decimal" defaultValue={estado.valores?.areaTerreno ?? valoresIniciais.areaTerreno ?? ""} placeholder="0,00" className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
            <MensagemErro mensagens={estado.erros?.areaTerreno} />
          </div>
          <div>
            <label htmlFor="areaConstruida" className="block text-sm font-medium text-slate-700">Área construída (m²)</label>
            <input id="areaConstruida" name="areaConstruida" inputMode="decimal" defaultValue={estado.valores?.areaConstruida ?? valoresIniciais.areaConstruida ?? ""} placeholder="0,00" className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
            <MensagemErro mensagens={estado.erros?.areaConstruida} />
          </div>
          <div>
            <label
              htmlFor="area"
              className="block text-sm font-medium text-slate-700"
            >
              Área (m²)
            </label>

            <input
              id="area"
              name="area"
              type="text"
              inputMode="decimal"
              value={area}
              onChange={(evento) =>
                setArea(
                  evento.target
                    .value,
                )
              }
              placeholder="0,00"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.area
              }
            />
          </div>

          <div>
            <label
              htmlFor="valorOferta"
              className="block text-sm font-medium text-slate-700"
            >
              Valor da oferta
            </label>

            <input
              id="valorOferta"
              name="valorOferta"
              type="text"
              inputMode="decimal"
              value={
                valorOferta
              }
              onChange={(evento) =>
                setValorOferta(
                  evento.target
                    .value,
                )
              }
              placeholder="0,00"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.valorOferta
              }
            />
          </div>

          <div>
            <label
              htmlFor="valorMetroQuadrado"
              className="block text-sm font-medium text-slate-700"
            >
              Valor por m²
            </label>

            <input
              id="valorMetroQuadrado"
              name="valorMetroQuadrado"
              type="text"
              inputMode="decimal"
              value={
                valorMetroQuadrado
              }
              readOnly
              placeholder="Calculado automaticamente"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.valorMetroQuadrado
              }
            />
          </div>

          <div>
            <label
              htmlFor="fatorOferta"
              className="block text-sm font-medium text-slate-700"
            >
              Fator de oferta (opcional)
            </label>

            <input
              id="fatorOferta"
              name="fatorOferta"
              type="text"
              inputMode="decimal"
              value={
                fatorOferta
              }
              onChange={(evento) =>
                setFatorOferta(
                  evento.target
                    .value,
                )
              }
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.fatorOferta
              }
            />

            <p className="mt-2 text-xs leading-5 text-slate-500">
              Deixe em branco para utilizar
              o preço anunciado sem ajuste.
              Preencha somente quando houver
              fundamento técnico para aplicar
              um fator de oferta.
            </p>
          </div>

          <div>
            <label
              htmlFor="valorHomogeneizado"
              className="block text-sm font-medium text-slate-700"
            >
              Valor unitário
              homogeneizado (R$/m²)
            </label>

            <input
              id="valorHomogeneizado"
              name="valorHomogeneizado"
              type="text"
              inputMode="decimal"
              value={
                valorHomogeneizado
              }
              readOnly
              placeholder="Calculado automaticamente"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.valorHomogeneizado
              }
            />

            <p className="mt-2 text-xs leading-5 text-slate-500">
              Este valor representa o
              preço unitário da
              amostra após os ajustes.
              Não corresponde ao valor
              total do imóvel.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-lg border border-blue-200 bg-blue-50 p-4">
          <p className="text-sm font-semibold text-blue-950">
            Como o valor é
            formado
          </p>

          <p className="mt-2 text-xs leading-5 text-blue-900">
            O valor por metro
            quadrado é calculado
            automaticamente dividindo
            o valor da oferta pela
            área da amostra. A prévia
            desta tela considera o
            fator de oferta. Fatores
            adicionais de
            homogeneização
            cadastrados para a
            amostra também serão
            incorporados ao valor
            unitário homogeneizado
            final.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-amber-300 bg-amber-50 p-6 shadow-sm">
        <div className="flex flex-col gap-2">
          <div>
            <span className="inline-flex rounded-full bg-amber-200 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-amber-950">
              Análise técnica
            </span>
          </div>

          <h2 className="text-lg font-semibold text-slate-900">
            Justificativa técnica
            e observações
          </h2>

          <p className="max-w-4xl text-sm leading-6 text-slate-700">
            Utilize este campo para
            registrar particularidades
            da amostra e,
            principalmente, para
            justificar tecnicamente a
            ausência de ajuste quando
            houver diferenças entre
            este elemento comparável e
            o imóvel avaliando.
          </p>
        </div>

        <div className="mt-5 rounded-lg border border-amber-200 bg-white p-4">
          <p className="text-sm font-semibold text-amber-950">
            Quando preencher este
            campo?
          </p>

          <p className="mt-2 text-sm leading-6 text-slate-700">
            Se a amostra possuir, por
            exemplo, quantidade
            diferente de quartos,
            suítes, banheiros ou vagas
            e você concluir que essa
            diferença não exige fator
            específico, registre aqui
            o fundamento técnico da
            decisão.
          </p>

          <p className="mt-2 text-xs leading-5 text-slate-500">
            Se houver necessidade de
            ajuste quantitativo, use o
            módulo de fatores de
            homogeneização da amostra
            em vez de simplesmente
            justificar a diferença.
          </p>
        </div>

        <label
          htmlFor="analiseComparativa"
          className="mt-5 block text-sm font-semibold text-slate-800"
        >
          Leitura desta referência em relação ao imóvel avaliando
        </label>
        <textarea id="analiseComparativa" name="analiseComparativa" rows={5} defaultValue={estado.valores?.analiseComparativa ?? valoresIniciais.analiseComparativa ?? ""} placeholder="Explique por que esta referência sustenta, limita ou apenas contextualiza a conclusão." className="mt-2 w-full rounded-lg border border-amber-300 bg-white px-3 py-3 text-sm leading-6 text-slate-900 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-100" />
        <MensagemErro mensagens={estado.erros?.analiseComparativa} />

        <label
          htmlFor="observacoes"
          className="mt-5 block text-sm font-semibold text-slate-800"
        >
          Justificativa técnica /
          observações da amostra
        </label>

        {diferencasTratamento.length > 0 ? (
          <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 p-4">
            <p className="text-sm leading-6 text-blue-950">
              O sistema pode preparar uma sugestão com base nas diferenças identificadas. Revise o fundamento antes de salvar.
            </p>
            <button
              type="button"
              onClick={() => {
                const sugestao = gerarSugestaoTratamento(diferencasTratamento);
                setObservacoes((textoAtual) =>
                  textoAtual.trim()
                    ? `${textoAtual.trim()}\n\n${sugestao}`
                    : sugestao,
                );
              }}
              className="mt-3 inline-flex h-10 items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              Sugerir tratamento técnico
            </button>
          </div>
        ) : null}

        <textarea
          id="observacoes"
          name="observacoes"
          rows={7}
          value={observacoes}
          onChange={(evento) => setObservacoes(evento.target.value)}
          placeholder="Ex.: Embora a amostra apresente uma vaga adicional em relação ao imóvel avaliando, não foi aplicado ajuste específico porque..."
          className="mt-2 w-full rounded-lg border border-amber-300 bg-white px-3 py-3 text-sm leading-6 text-slate-900 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-100"
        />

        <MensagemErro
          mensagens={
            estado.erros
              ?.observacoes
          }
        />

        <p className="mt-3 text-xs leading-5 text-amber-900">
          Este texto poderá servir de
          suporte à memória técnica da
          comparação. Evite frases
          genéricas como “sem ajuste”
          ou “considerado compatível”
          sem explicar o motivo.
        </p>
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href={voltarUrl}
          className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Cancelar
        </Link>

        <BotaoSalvar
          modo={modo}
        />
      </div>
    </form>
  );
}
