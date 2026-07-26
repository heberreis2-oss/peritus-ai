"use client";

import {
  criarAmbiente,
  type AmbienteActionState,
} from "@/actions/ambiente";
import FormField from "@/components/ui/FormField";
import TextArea from "@/components/ui/TextArea";
import TextInput from "@/components/ui/TextInput";
import Link from "next/link";
import { useActionState, useState } from "react";

const estadoInicial: AmbienteActionState = {
  sucesso: false,
  mensagem: "",
};

const formularioInicial = {
  nome: "",
  tipo: "",
  descricao: "",
};

type CampoFormulario = keyof typeof formularioInicial;

type NovoAmbienteFormProps = {
  avaliacaoId: string;
  vistoriaId: string;
};

function MensagemErro({
  mensagem,
}: {
  mensagem?: string;
}) {
  if (!mensagem) {
    return null;
  }

  return (
    <p className="mt-1 text-sm text-red-600">
      {mensagem}
    </p>
  );
}

export default function NovoAmbienteForm({
  avaliacaoId,
  vistoriaId,
}: NovoAmbienteFormProps) {
  const [formData, setFormData] =
    useState(formularioInicial);

  const criarAmbienteComContexto = criarAmbiente.bind(
    null,
    avaliacaoId,
    vistoriaId,
  );

  const [estado, formAction, pendente] = useActionState(
    criarAmbienteComContexto,
    estadoInicial,
  );

  function atualizarCampo(
    campo: CampoFormulario,
    valor: string,
  ) {
    setFormData((dadosAtuais) => ({
      ...dadosAtuais,
      [campo]: valor,
    }));
  }

  const ambientesUrl =
    `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/ambientes`;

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
          Dados do ambiente
        </h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FormField
              label="Nome"
              htmlFor="nome"
              required
            >
              <TextInput
                id="nome"
                name="nome"
                value={formData.nome}
                onChange={(valor) =>
                  atualizarCampo("nome", valor)
                }
                placeholder="Ex.: Sala de estar"
                required
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.nome?.[0]}
            />
          </div>

          <div>
            <FormField
              label="Tipo"
              htmlFor="tipo"
            >
              <TextInput
                id="tipo"
                name="tipo"
                value={formData.tipo}
                onChange={(valor) =>
                  atualizarCampo("tipo", valor)
                }
                placeholder="Ex.: Área interna"
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.tipo?.[0]}
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">
          Descrição
        </h3>

        <FormField
          label="Descrição do ambiente"
          htmlFor="descricao"
        >
          <TextArea
            id="descricao"
            name="descricao"
            value={formData.descricao}
            onChange={(valor) =>
              atualizarCampo("descricao", valor)
            }
            placeholder="Descreva as principais características observadas no ambiente..."
            rows={5}
          />
        </FormField>

        <MensagemErro
          mensagem={estado.erros?.descricao?.[0]}
        />
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href={ambientesUrl}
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
            ? "Salvando..."
            : "Salvar ambiente"}
        </button>
      </div>
    </form>
  );
}