import FormField from "@/components/ui/FormField";
import SelectInput from "@/components/ui/SelectInput";
import TextInput from "@/components/ui/TextInput";
import { tiposImovel } from "@/data/imoveis";
import { finalidadesImovel } from "./constantes";
import MensagemErro from "./MensagemErro";
import type {
  AtualizarCampo,
  ClienteOption,
  ErrosFormulario,
  ImovelFormData,
} from "./tipos";

type DadosGeraisProps = {
  formData: ImovelFormData;
  clientes: ClienteOption[];
  erros?: ErrosFormulario;
  atualizarCampo: AtualizarCampo;
};

export default function DadosGerais({
  formData,
  clientes,
  erros,
  atualizarCampo,
}: DadosGeraisProps) {
  const clientesOptions = clientes.map((cliente) => ({
    value: cliente.id,
    label: `${cliente.codigo} — ${cliente.nome}`,
  }));

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="mb-6 text-lg font-semibold text-slate-900">
        Dados gerais
      </h3>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <FormField label="Cliente" htmlFor="clienteId">
            <SelectInput
              id="clienteId"
              name="clienteId"
              value={formData.clienteId}
              onChange={(valor) =>
                atualizarCampo("clienteId", valor)
              }
              options={clientesOptions}
              placeholder="Selecione um cliente"
            />
          </FormField>

          <MensagemErro
            mensagem={erros?.clienteId?.[0]}
          />
        </div>

        <div className="sm:col-span-2">
          <FormField
            label="Título do imóvel"
            htmlFor="titulo"
            required
          >
            <TextInput
              id="titulo"
              name="titulo"
              value={formData.titulo}
              onChange={(valor) =>
                atualizarCampo("titulo", valor)
              }
              placeholder="Ex.: Casa residencial no Centro"
              required
            />
          </FormField>

          <MensagemErro mensagem={erros?.titulo?.[0]} />
        </div>

        <div>
          <FormField
            label="Tipo do imóvel"
            htmlFor="tipo"
            required
          >
            <SelectInput
              id="tipo"
              name="tipo"
              value={formData.tipo}
              onChange={(valor) =>
                atualizarCampo("tipo", valor)
              }
              options={tiposImovel}
              placeholder="Selecione o tipo"
              required
            />
          </FormField>

          <MensagemErro mensagem={erros?.tipo?.[0]} />
        </div>

        <div>
          <FormField
            label="Finalidade"
            htmlFor="finalidade"
          >
            <SelectInput
              id="finalidade"
              name="finalidade"
              value={formData.finalidade}
              onChange={(valor) =>
                atualizarCampo("finalidade", valor)
              }
              options={finalidadesImovel}
              placeholder="Selecione a finalidade"
            />
          </FormField>

          <MensagemErro
            mensagem={erros?.finalidade?.[0]}
          />
        </div>
      </div>
    </section>
  );
}