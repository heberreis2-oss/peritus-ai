"use client";

import FormField from "@/components/ui/FormField";
import SelectInput from "@/components/ui/SelectInput";
import TextArea from "@/components/ui/TextArea";
import TextInput from "@/components/ui/TextInput";
import Link from "next/link";
import { useState } from "react";

type FormData = {
  cliente: string;
  imovel: string;
  finalidade: string;
  metodoAvaliacao: string;
  dataVistoria: string;
  responsavel: string;
  observacoes: string;
};

const initialFormData: FormData = {
  cliente: "",
  imovel: "",
  finalidade: "",
  metodoAvaliacao: "",
  dataVistoria: "",
  responsavel: "heber",
  observacoes: "",
};

const clientes = [
  { value: "maria-silva", label: "Maria Silva" },
  { value: "joao-pereira", label: "João Pereira" },
  { value: "ana-costa", label: "Ana Costa" },
  { value: "tech-solutions", label: "Tech Solutions Ltda" },
  { value: "logistica-norte", label: "Logística Norte S/A" },
];

const imoveis = [
  { value: "apt-paulista", label: "Apartamento — Av. Paulista, 1200" },
  { value: "casa-flores", label: "Casa — Rua das Flores, 45" },
  { value: "sala-centro", label: "Sala comercial — Centro Empresarial" },
  { value: "terreno-jardim", label: "Terreno — Loteamento Jardim Verde" },
  { value: "galpao-industrial", label: "Galpão — Distrito Industrial" },
];

const finalidades = [
  { value: "compra-venda", label: "Compra e venda" },
  { value: "financiamento", label: "Financiamento" },
  { value: "locacao", label: "Locação" },
  { value: "inventario", label: "Inventário" },
  { value: "garantia", label: "Garantia" },
  { value: "seguro", label: "Seguro" },
  { value: "desapropriacao", label: "Desapropriação" },
];

const metodosAvaliacao = [
  { value: "comparativo", label: "Comparativo direto de dados de mercado" },
  { value: "evolutivo", label: "Evolutivo" },
  { value: "involutivo", label: "Involutivo" },
  { value: "renda", label: "Renda" },
  { value: "misto", label: "Misto" },
];

const responsaveis = [
  { value: "heber", label: "Heber — Perito Avaliador" },
  { value: "carla", label: "Carla Mendes — Perita Avaliadora" },
  { value: "ricardo", label: "Ricardo Alves — Perito Avaliador" },
];

export default function NovaAvaliacaoForm() {
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [saved, setSaved] = useState(false);

  function updateField<K extends keyof FormData>(field: K, value: FormData[K]) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setSaved(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    console.log("Nova avaliação:", formData);
    setSaved(true);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {saved && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Avaliação salva com sucesso! (dados apenas em memória — banco de dados
          ainda não configurado)
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-6 text-lg font-semibold text-slate-900">
          Dados da avaliação
        </h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Cliente" htmlFor="cliente" required>
            <SelectInput
              id="cliente"
              name="cliente"
              value={formData.cliente}
              onChange={(value) => updateField("cliente", value)}
              options={clientes}
              placeholder="Selecione o cliente"
              required
            />
          </FormField>

          <FormField label="Imóvel" htmlFor="imovel" required>
            <SelectInput
              id="imovel"
              name="imovel"
              value={formData.imovel}
              onChange={(value) => updateField("imovel", value)}
              options={imoveis}
              placeholder="Selecione o imóvel"
              required
            />
          </FormField>

          <FormField label="Finalidade" htmlFor="finalidade" required>
            <SelectInput
              id="finalidade"
              name="finalidade"
              value={formData.finalidade}
              onChange={(value) => updateField("finalidade", value)}
              options={finalidades}
              placeholder="Selecione a finalidade"
              required
            />
          </FormField>

          <FormField
            label="Método de Avaliação"
            htmlFor="metodoAvaliacao"
            required
          >
            <SelectInput
              id="metodoAvaliacao"
              name="metodoAvaliacao"
              value={formData.metodoAvaliacao}
              onChange={(value) => updateField("metodoAvaliacao", value)}
              options={metodosAvaliacao}
              placeholder="Selecione o método"
              required
            />
          </FormField>

          <FormField label="Data da vistoria" htmlFor="dataVistoria" required>
            <TextInput
              id="dataVistoria"
              name="dataVistoria"
              type="date"
              value={formData.dataVistoria}
              onChange={(value) => updateField("dataVistoria", value)}
              required
            />
          </FormField>

          <FormField label="Responsável" htmlFor="responsavel" required>
            <SelectInput
              id="responsavel"
              name="responsavel"
              value={formData.responsavel}
              onChange={(value) => updateField("responsavel", value)}
              options={responsaveis}
              required
            />
          </FormField>

          <div className="sm:col-span-2">
            <FormField label="Observações" htmlFor="observacoes">
              <TextArea
                id="observacoes"
                name="observacoes"
                value={formData.observacoes}
                onChange={(value) => updateField("observacoes", value)}
                placeholder="Informações adicionais sobre a avaliação..."
                rows={4}
              />
            </FormField>
          </div>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Cancelar
        </Link>
        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
        >
          Salvar
        </button>
      </div>
    </form>
  );
}
