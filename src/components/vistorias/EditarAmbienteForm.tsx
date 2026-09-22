"use client";

import {
  atualizarAmbiente,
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

type EditarAmbienteFormProps = {
  avaliacaoId: string;
  vistoriaId: string;
  ambiente: {
    id: string;
    nome: string;
    tipo: string | null;
    descricao: string | null;
    caracteristicas: string | null;
    observacoes: string | null;
  };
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

export default function EditarAmbienteForm({
  avaliacaoId,
  vistoriaId,
  ambiente,
}: EditarAmbienteFormProps) {
  const [formData, setFormData] = useState({
    nome: ambiente.nome,
    tipo: ambiente.tipo ?? "",
    descricao: ambiente.descricao ?? "",
    caracteristicas: ambiente.caracteristicas ?? "",
    observacoes: ambiente.observacoes ?? "",
  });

  const atualizarAmbienteComContexto =
    atualizarAmbiente.bind(
      null,
      avaliacaoId,
      vistoriaId,
      ambiente.id,
    );

  const [estado, formAction, pendente] = useActionState(
    atualizarAmbienteComContexto,
    estadoInicial,
  );

  function atualizarCampo(
    campo: keyof typeof formData,
    valor: string,
  ) {
    setFormData((dadosAtuais) => ({
      ...dadosAtuais,
      [campo]: valor,
    }));
  }

  const ambienteUrl =
    `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/ambientes/${ambiente.id}`;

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
          Informações técnicas
        </h3>

        <div className="space-y-5">
          <div>
            <FormField
              label="Descrição"
              htmlFor="descricao"
            >
              <TextArea
                id="descricao"
                name="descricao"
                value={formData.descricao}
                onChange={(valor) =>
                  atualizarCampo("descricao", valor)
                }
                placeholder="Descreva o ambiente..."
                rows={5}
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.descricao?.[0]}
            />
          </div>

          <div>
            <FormField
              label="Características"
              htmlFor="caracteristicas"
            >
              <TextArea
                id="caracteristicas"
                name="caracteristicas"
                value={formData.caracteristicas}
                onChange={(valor) =>
                  atualizarCampo(
                    "caracteristicas",
                    valor,
                  )
                }
                placeholder="Informe acabamento, estado de conservação, materiais e demais características..."
                rows={5}
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros?.caracteristicas?.[0]
              }
            />
          </div>

          <div>
            <FormField
              label="Observações"
              htmlFor="observacoes"
            >
              <TextArea
                id="observacoes"
                name="observacoes"
                value={formData.observacoes}
                onChange={(valor) =>
                  atualizarCampo("observacoes", valor)
                }
                placeholder="Registre observações adicionais..."
                rows={5}
              />
            </FormField>

            <MensagemErro
              mensagem={estado.erros?.observacoes?.[0]}
            />
          </div>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href={ambienteUrl}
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
            : "Salvar alterações"}
        </button>
      </div>
    </form>
  );
}