"use client";

import FormField from "@/components/ui/FormField";
import SelectInput from "@/components/ui/SelectInput";
import TextArea from "@/components/ui/TextArea";
import TextInput from "@/components/ui/TextInput";
import { estadosBrasil } from "@/data/clientes";
import Link from "next/link";
import { useState } from "react";

type FormData = {
  nome: string;
  cpfCnpj: string;
  rg: string;
  telefone: string;
  whatsapp: string;
  email: string;
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  observacoes: string;
};

const initialFormData: FormData = {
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

export default function NovoClienteForm() {
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [saved, setSaved] = useState(false);

  function updateField<K extends keyof FormData>(field: K, value: FormData[K]) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setSaved(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    console.log("Novo cliente:", formData);
    setSaved(true);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {saved && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Cliente salvo com sucesso! (dados apenas em memória — banco de dados
          ainda não configurado)
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">
          Dados pessoais
        </h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Nome" htmlFor="nome" required>
            <TextInput
              id="nome"
              name="nome"
              value={formData.nome}
              onChange={(value) => updateField("nome", value)}
              placeholder="Nome completo ou razão social"
              required
            />
          </FormField>

          <FormField label="CPF/CNPJ" htmlFor="cpfCnpj" required>
            <TextInput
              id="cpfCnpj"
              name="cpfCnpj"
              value={formData.cpfCnpj}
              onChange={(value) => updateField("cpfCnpj", value)}
              placeholder="000.000.000-00 ou 00.000.000/0000-00"
              required
            />
          </FormField>

          <FormField label="RG" htmlFor="rg">
            <TextInput
              id="rg"
              name="rg"
              value={formData.rg}
              onChange={(value) => updateField("rg", value)}
              placeholder="Número do RG"
            />
          </FormField>

          <FormField label="Telefone" htmlFor="telefone" required>
            <TextInput
              id="telefone"
              name="telefone"
              value={formData.telefone}
              onChange={(value) => updateField("telefone", value)}
              placeholder="(00) 00000-0000"
              required
            />
          </FormField>

          <FormField label="WhatsApp" htmlFor="whatsapp">
            <TextInput
              id="whatsapp"
              name="whatsapp"
              value={formData.whatsapp}
              onChange={(value) => updateField("whatsapp", value)}
              placeholder="(00) 00000-0000"
            />
          </FormField>

          <FormField label="Email" htmlFor="email">
            <TextInput
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={(value) => updateField("email", value)}
              placeholder="email@exemplo.com"
            />
          </FormField>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">Endereço</h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="CEP" htmlFor="cep">
            <TextInput
              id="cep"
              name="cep"
              value={formData.cep}
              onChange={(value) => updateField("cep", value)}
              placeholder="00000-000"
            />
          </FormField>

          <FormField label="Rua" htmlFor="rua">
            <TextInput
              id="rua"
              name="rua"
              value={formData.rua}
              onChange={(value) => updateField("rua", value)}
              placeholder="Nome da rua"
            />
          </FormField>

          <FormField label="Número" htmlFor="numero">
            <TextInput
              id="numero"
              name="numero"
              value={formData.numero}
              onChange={(value) => updateField("numero", value)}
              placeholder="Nº"
            />
          </FormField>

          <FormField label="Complemento" htmlFor="complemento">
            <TextInput
              id="complemento"
              name="complemento"
              value={formData.complemento}
              onChange={(value) => updateField("complemento", value)}
              placeholder="Apto, sala, bloco..."
            />
          </FormField>

          <FormField label="Bairro" htmlFor="bairro">
            <TextInput
              id="bairro"
              name="bairro"
              value={formData.bairro}
              onChange={(value) => updateField("bairro", value)}
              placeholder="Bairro"
            />
          </FormField>

          <FormField label="Cidade" htmlFor="cidade">
            <TextInput
              id="cidade"
              name="cidade"
              value={formData.cidade}
              onChange={(value) => updateField("cidade", value)}
              placeholder="Cidade"
            />
          </FormField>

          <FormField label="Estado" htmlFor="estado">
            <SelectInput
              id="estado"
              name="estado"
              value={formData.estado}
              onChange={(value) => updateField("estado", value)}
              options={estadosBrasil}
              placeholder="Selecione o estado"
            />
          </FormField>

          <div className="sm:col-span-2">
            <FormField label="Observações" htmlFor="observacoes">
              <TextArea
                id="observacoes"
                name="observacoes"
                value={formData.observacoes}
                onChange={(value) => updateField("observacoes", value)}
                placeholder="Informações adicionais sobre o cliente..."
                rows={4}
              />
            </FormField>
          </div>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href="/clientes"
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Cancelar
        </Link>
        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
        >
          Salvar Cliente
        </button>
      </div>
    </form>
  );
}
