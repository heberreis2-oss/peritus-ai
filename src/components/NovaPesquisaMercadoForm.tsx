"use client";

import {
  atualizarPesquisaMercado,
  criarPesquisaMercado,
  type PesquisaMercadoActionState,
} from "@/actions/pesquisaMercado";
import FormField from "@/components/ui/FormField";
import SelectInput from "@/components/ui/SelectInput";
import TextArea from "@/components/ui/TextArea";
import TextInput from "@/components/ui/TextInput";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";

type AvaliacaoOption = {
  id: string;
  codigo: string;
  titulo: string;
};

export type PesquisaMercadoInitialData = {
  id: string;
  avaliacaoId: string;
  titulo: string;
  finalidade: string;
  cidade: string;
  estado: string;
  bairroRegiao: string;
  tipologia: string;
  areaMinima: string;
  areaMaxima: string;
  valorMinimo: string;
  valorMaximo: string;
  dataPesquisa: string;
  observacoes: string;
  status: string;
};

type NovaPesquisaMercadoFormProps = {
  avaliacoes: AvaliacaoOption[];
  modo?: "novo" | "editar";
  initialData?: PesquisaMercadoInitialData;
};

type FormDataState = Omit<PesquisaMercadoInitialData, "id">;

const estadoInicialAction: PesquisaMercadoActionState = {
  sucesso: false,
  mensagem: "",
};

const estadoInicialFormulario: FormDataState = {
  avaliacaoId: "",
  titulo: "",
  finalidade: "",
  cidade: "",
  estado: "",
  bairroRegiao: "",
  tipologia: "",
  areaMinima: "",
  areaMaxima: "",
  valorMinimo: "",
  valorMaximo: "",
  dataPesquisa: "",
  observacoes: "",
  status: "RASCUNHO",
};

const finalidades = [
  { value: "COMPRA_VENDA", label: "Compra e venda" },
  { value: "LOCACAO", label: "Locação" },
  { value: "FINANCIAMENTO", label: "Financiamento" },
  { value: "GARANTIA", label: "Garantia" },
  { value: "JUDICIAL", label: "Judicial" },
  { value: "INVENTARIO", label: "Inventário" },
  { value: "DESAPROPRIACAO", label: "Desapropriação" },
  { value: "OUTRA", label: "Outra" },
];

const tipologias = [
  { value: "APARTAMENTO", label: "Apartamento" },
  { value: "CASA", label: "Casa" },
  { value: "TERRENO", label: "Terreno" },
  { value: "SALA_COMERCIAL", label: "Sala comercial" },
  { value: "LOJA", label: "Loja" },
  { value: "GALPAO", label: "Galpão" },
  { value: "PREDIO", label: "Prédio" },
  { value: "RURAL", label: "Rural" },
  { value: "OUTRO", label: "Outro" },
];

const statusPesquisa = [
  { value: "RASCUNHO", label: "Rascunho" },
  { value: "EM_ANDAMENTO", label: "Em andamento" },
  { value: "CONCLUIDA", label: "Concluída" },
  { value: "CANCELADA", label: "Cancelada" },
];

function MensagemErro({ mensagens }: { mensagens?: string[] }) {
  if (!mensagens?.length) return null;

  return <p className="mt-1 text-sm text-red-600">{mensagens[0]}</p>;
}

export default function NovaPesquisaMercadoForm({
  avaliacoes,
  modo = "novo",
  initialData,
}: NovaPesquisaMercadoFormProps) {
  const [formData, setFormData] = useState<FormDataState>(
    initialData
      ? {
          avaliacaoId: initialData.avaliacaoId,
          titulo: initialData.titulo,
          finalidade: initialData.finalidade,
          cidade: initialData.cidade,
          estado: initialData.estado,
          bairroRegiao: initialData.bairroRegiao,
          tipologia: initialData.tipologia,
          areaMinima: initialData.areaMinima,
          areaMaxima: initialData.areaMaxima,
          valorMinimo: initialData.valorMinimo,
          valorMaximo: initialData.valorMaximo,
          dataPesquisa: initialData.dataPesquisa,
          observacoes: initialData.observacoes,
          status: initialData.status,
        }
      : estadoInicialFormulario,
  );

  const action =
    modo === "editar" && initialData?.id
      ? atualizarPesquisaMercado.bind(null, initialData.id)
      : criarPesquisaMercado;

  const [estado, formAction, pendente] = useActionState(
    action,
    estadoInicialAction,
  );

  const opcoesAvaliacoes = useMemo(
    () =>
      avaliacoes.map((avaliacao) => ({
        value: avaliacao.id,
        label: `${avaliacao.codigo} — ${avaliacao.titulo}`,
      })),
    [avaliacoes],
  );

  function atualizarCampo<K extends keyof FormDataState>(
    campo: K,
    valor: FormDataState[K],
  ) {
    setFormData((dadosAtuais) => ({ ...dadosAtuais, [campo]: valor }));
  }

  const hrefCancelar =
    modo === "editar" && initialData?.id
      ? `/pesquisa-mercado/${initialData.id}`
      : "/pesquisa-mercado";

  return (
    <form action={formAction} className="space-y-6">
      {estado.mensagem && !estado.sucesso && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {estado.mensagem}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">
          Identificação da pesquisa
        </h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField label="Título da pesquisa" htmlFor="titulo" required>
              <TextInput
                id="titulo"
                name="titulo"
                value={formData.titulo}
                onChange={(valor) => atualizarCampo("titulo", valor)}
                placeholder="Ex.: Pesquisa de mercado residencial no bairro Centro"
                required
              />
            </FormField>
            <MensagemErro mensagens={estado.erros?.titulo} />
          </div>

          <div>
            <FormField label="Avaliação vinculada" htmlFor="avaliacaoId">
              <SelectInput
                id="avaliacaoId"
                name="avaliacaoId"
                value={formData.avaliacaoId}
                onChange={(valor) => atualizarCampo("avaliacaoId", valor)}
                options={opcoesAvaliacoes}
                placeholder="Selecione uma avaliação"
              />
            </FormField>
            <MensagemErro mensagens={estado.erros?.avaliacaoId} />
          </div>

          <div>
            <FormField label="Status" htmlFor="status" required>
              <SelectInput
                id="status"
                name="status"
                value={formData.status}
                onChange={(valor) => atualizarCampo("status", valor)}
                options={statusPesquisa}
                required
              />
            </FormField>
            <MensagemErro mensagens={estado.erros?.status} />
          </div>

          <div>
            <FormField label="Finalidade" htmlFor="finalidade">
              <SelectInput
                id="finalidade"
                name="finalidade"
                value={formData.finalidade}
                onChange={(valor) => atualizarCampo("finalidade", valor)}
                options={finalidades}
                placeholder="Selecione a finalidade"
              />
            </FormField>
            <MensagemErro mensagens={estado.erros?.finalidade} />
          </div>

          <div>
            <FormField label="Tipologia" htmlFor="tipologia">
              <SelectInput
                id="tipologia"
                name="tipologia"
                value={formData.tipologia}
                onChange={(valor) => atualizarCampo("tipologia", valor)}
                options={tipologias}
                placeholder="Selecione a tipologia"
              />
            </FormField>
            <MensagemErro mensagens={estado.erros?.tipologia} />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">
          Localização e abrangência
        </h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FormField label="Cidade" htmlFor="cidade">
              <TextInput
                id="cidade"
                name="cidade"
                value={formData.cidade}
                onChange={(valor) => atualizarCampo("cidade", valor)}
                placeholder="Ex.: São Paulo"
              />
            </FormField>
            <MensagemErro mensagens={estado.erros?.cidade} />
          </div>

          <div>
            <FormField label="Estado" htmlFor="estado">
              <TextInput
                id="estado"
                name="estado"
                value={formData.estado}
                onChange={(valor) =>
                  atualizarCampo("estado", valor.toUpperCase().slice(0, 2))
                }
                placeholder="Ex.: SP"
              />
            </FormField>
            <MensagemErro mensagens={estado.erros?.estado} />
          </div>

          <div className="sm:col-span-2">
            <FormField label="Bairro ou região" htmlFor="bairroRegiao">
              <TextInput
                id="bairroRegiao"
                name="bairroRegiao"
                value={formData.bairroRegiao}
                onChange={(valor) => atualizarCampo("bairroRegiao", valor)}
                placeholder="Ex.: Centro, Zona Sul ou região metropolitana"
              />
            </FormField>
            <MensagemErro mensagens={estado.erros?.bairroRegiao} />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">
          Faixas da pesquisa
        </h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FormField label="Área mínima (m²)" htmlFor="areaMinima">
              <TextInput
                id="areaMinima"
                name="areaMinima"
                value={formData.areaMinima}
                onChange={(valor) => atualizarCampo("areaMinima", valor)}
                placeholder="Ex.: 50,00"
              />
            </FormField>
            <MensagemErro mensagens={estado.erros?.areaMinima} />
          </div>

          <div>
            <FormField label="Área máxima (m²)" htmlFor="areaMaxima">
              <TextInput
                id="areaMaxima"
                name="areaMaxima"
                value={formData.areaMaxima}
                onChange={(valor) => atualizarCampo("areaMaxima", valor)}
                placeholder="Ex.: 150,00"
              />
            </FormField>
            <MensagemErro mensagens={estado.erros?.areaMaxima} />
          </div>

          <div>
            <FormField label="Valor mínimo" htmlFor="valorMinimo">
              <TextInput
                id="valorMinimo"
                name="valorMinimo"
                value={formData.valorMinimo}
                onChange={(valor) => atualizarCampo("valorMinimo", valor)}
                placeholder="Ex.: 250.000,00"
              />
            </FormField>
            <MensagemErro mensagens={estado.erros?.valorMinimo} />
          </div>

          <div>
            <FormField label="Valor máximo" htmlFor="valorMaximo">
              <TextInput
                id="valorMaximo"
                name="valorMaximo"
                value={formData.valorMaximo}
                onChange={(valor) => atualizarCampo("valorMaximo", valor)}
                placeholder="Ex.: 800.000,00"
              />
            </FormField>
            <MensagemErro mensagens={estado.erros?.valorMaximo} />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">
          Informações complementares
        </h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FormField label="Data da pesquisa" htmlFor="dataPesquisa">
              <TextInput
                id="dataPesquisa"
                name="dataPesquisa"
                type="date"
                value={formData.dataPesquisa}
                onChange={(valor) => atualizarCampo("dataPesquisa", valor)}
              />
            </FormField>
            <MensagemErro mensagens={estado.erros?.dataPesquisa} />
          </div>

          <div className="sm:col-span-2">
            <FormField label="Observações" htmlFor="observacoes">
              <TextArea
                id="observacoes"
                name="observacoes"
                value={formData.observacoes}
                onChange={(valor) => atualizarCampo("observacoes", valor)}
                placeholder="Critérios utilizados, fontes consultadas e outras informações relevantes..."
                rows={5}
              />
            </FormField>
            <MensagemErro mensagens={estado.erros?.observacoes} />
          </div>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href={hrefCancelar}
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Cancelar
        </Link>

        <button
          type="submit"
          disabled={pendente}
          className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pendente
            ? modo === "editar"
              ? "Atualizando..."
              : "Salvando..."
            : modo === "editar"
              ? "Atualizar pesquisa"
              : "Salvar pesquisa"}
        </button>
      </div>
    </form>
  );
}