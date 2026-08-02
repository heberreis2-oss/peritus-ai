"use client";

import {
  criarCliente,
  type ClienteActionState,
} from "@/actions/cliente";
import FormField from "@/components/ui/FormField";
import SelectInput from "@/components/ui/SelectInput";
import TextArea from "@/components/ui/TextArea";
import TextInput from "@/components/ui/TextInput";
import { estadosBrasil } from "@/data/clientes";
import Link from "next/link";
import {
  useActionState,
  useState,
} from "react";

type NovoClienteFormProps = {
  returnTo?: string;
};

const estadoInicial: ClienteActionState = {
  sucesso: false,
  mensagem: "",
};

const formularioInicial = {
  nome: "",
  cpfCnpj: "",
  rg: "",
  telefone: "",
  whatsapp: "",
  email: "",
  cep: "",
  rua: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "",
  observacoes: "",
};

type CampoFormulario =
  keyof typeof formularioInicial;

type MensagemErroProps = {
  mensagem?: string;
};

function MensagemErro({
  mensagem,
}: MensagemErroProps) {
  if (!mensagem) {
    return null;
  }

  return (
    <p className="mt-1 text-sm text-red-600">
      {mensagem}
    </p>
  );
}

export default function NovoClienteForm({
  returnTo = "",
}: NovoClienteFormProps) {
  const [formData, setFormData] =
    useState(formularioInicial);

  const [estado, formAction, pendente] =
    useActionState(
      criarCliente,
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

  const hrefCancelar =
    returnTo || "/clientes";

  return (
    <form
      action={formAction}
      className="space-y-6"
    >
      <input
        type="hidden"
        name="returnTo"
        value={returnTo}
      />

      {estado.mensagem &&
      !estado.sucesso ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {estado.mensagem}
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">
          Dados pessoais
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
                  atualizarCampo(
                    "nome",
                    valor,
                  )
                }
                placeholder="Nome completo ou razão social"
                required
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros?.nome?.[0]
              }
            />
          </div>

          <div>
            <FormField
              label="CPF/CNPJ"
              htmlFor="cpfCnpj"
              required
            >
              <TextInput
                id="cpfCnpj"
                name="cpfCnpj"
                value={formData.cpfCnpj}
                onChange={(valor) =>
                  atualizarCampo(
                    "cpfCnpj",
                    valor,
                  )
                }
                placeholder="000.000.000-00 ou 00.000.000/0000-00"
                required
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros?.cpfCnpj?.[0]
              }
            />
          </div>

          <div>
            <FormField
              label="RG"
              htmlFor="rg"
            >
              <TextInput
                id="rg"
                name="rg"
                value={formData.rg}
                onChange={(valor) =>
                  atualizarCampo(
                    "rg",
                    valor,
                  )
                }
                placeholder="Número do RG"
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros?.rg?.[0]
              }
            />
          </div>

          <div>
            <FormField
              label="Telefone"
              htmlFor="telefone"
              required
            >
              <TextInput
                id="telefone"
                name="telefone"
                value={formData.telefone}
                onChange={(valor) =>
                  atualizarCampo(
                    "telefone",
                    valor,
                  )
                }
                placeholder="(00) 00000-0000"
                required
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros?.telefone?.[0]
              }
            />
          </div>

          <div>
            <FormField
              label="WhatsApp"
              htmlFor="whatsapp"
            >
              <TextInput
                id="whatsapp"
                name="whatsapp"
                value={formData.whatsapp}
                onChange={(valor) =>
                  atualizarCampo(
                    "whatsapp",
                    valor,
                  )
                }
                placeholder="(00) 00000-0000"
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros?.whatsapp?.[0]
              }
            />
          </div>

          <div>
            <FormField
              label="E-mail"
              htmlFor="email"
            >
              <TextInput
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={(valor) =>
                  atualizarCampo(
                    "email",
                    valor,
                  )
                }
                placeholder="email@exemplo.com"
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros?.email?.[0]
              }
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">
          Endereço
        </h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FormField
              label="CEP"
              htmlFor="cep"
            >
              <TextInput
                id="cep"
                name="cep"
                value={formData.cep}
                onChange={(valor) =>
                  atualizarCampo(
                    "cep",
                    valor,
                  )
                }
                placeholder="00000-000"
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros?.cep?.[0]
              }
            />
          </div>

          <div>
            <FormField
              label="Rua"
              htmlFor="rua"
            >
              <TextInput
                id="rua"
                name="rua"
                value={formData.rua}
                onChange={(valor) =>
                  atualizarCampo(
                    "rua",
                    valor,
                  )
                }
                placeholder="Nome da rua"
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros?.rua?.[0]
              }
            />
          </div>

          <div>
            <FormField
              label="Número"
              htmlFor="numero"
            >
              <TextInput
                id="numero"
                name="numero"
                value={formData.numero}
                onChange={(valor) =>
                  atualizarCampo(
                    "numero",
                    valor,
                  )
                }
                placeholder="Número"
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros?.numero?.[0]
              }
            />
          </div>

          <div>
            <FormField
              label="Complemento"
              htmlFor="complemento"
            >
              <TextInput
                id="complemento"
                name="complemento"
                value={
                  formData.complemento
                }
                onChange={(valor) =>
                  atualizarCampo(
                    "complemento",
                    valor,
                  )
                }
                placeholder="Apartamento, sala, bloco..."
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros
                  ?.complemento?.[0]
              }
            />
          </div>

          <div>
            <FormField
              label="Bairro"
              htmlFor="bairro"
            >
              <TextInput
                id="bairro"
                name="bairro"
                value={formData.bairro}
                onChange={(valor) =>
                  atualizarCampo(
                    "bairro",
                    valor,
                  )
                }
                placeholder="Bairro"
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros?.bairro?.[0]
              }
            />
          </div>

          <div>
            <FormField
              label="Cidade"
              htmlFor="cidade"
            >
              <TextInput
                id="cidade"
                name="cidade"
                value={formData.cidade}
                onChange={(valor) =>
                  atualizarCampo(
                    "cidade",
                    valor,
                  )
                }
                placeholder="Cidade"
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros?.cidade?.[0]
              }
            />
          </div>

          <div>
            <FormField
              label="Estado"
              htmlFor="estado"
            >
              <SelectInput
                id="estado"
                name="estado"
                value={formData.estado}
                onChange={(valor) =>
                  atualizarCampo(
                    "estado",
                    valor,
                  )
                }
                options={estadosBrasil}
                placeholder="Selecione o estado"
              />
            </FormField>

            <MensagemErro
              mensagem={
                estado.erros?.estado?.[0]
              }
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">
          Informações adicionais
        </h3>

        <div>
          <FormField
            label="Observações"
            htmlFor="observacoes"
          >
            <TextArea
              id="observacoes"
              name="observacoes"
              value={
                formData.observacoes
              }
              onChange={(valor) =>
                atualizarCampo(
                  "observacoes",
                  valor,
                )
              }
              placeholder="Informações adicionais sobre o cliente..."
              rows={4}
            />
          </FormField>

          <MensagemErro
            mensagem={
              estado.erros
                ?.observacoes?.[0]
            }
          />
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
            ? "Salvando..."
            : "Salvar cliente"}
        </button>
      </div>
    </form>
  );
}