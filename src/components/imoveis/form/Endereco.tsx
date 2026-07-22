import FormField from "@/components/ui/FormField";
import SelectInput from "@/components/ui/SelectInput";
import TextInput from "@/components/ui/TextInput";
import { estadosBrasil } from "@/data/imoveis";
import MensagemErro from "./MensagemErro";
import type {
  AtualizarCampo,
  ErrosFormulario,
  ImovelFormData,
  StatusMensagem,
} from "./tipos";

type EnderecoProps = {
  formData: ImovelFormData;
  erros?: ErrosFormulario;
  atualizarCampo: AtualizarCampo;
  atualizarCep: (valor: string) => void;
  buscarCep: () => void;
  consultandoCep: boolean;
  statusCep: StatusMensagem;
};

export default function Endereco({
  formData,
  erros,
  atualizarCampo,
  atualizarCep,
  buscarCep,
  consultandoCep,
  statusCep,
}: EnderecoProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="mb-6 text-lg font-semibold text-slate-900">
        Endereço
      </h3>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <FormField label="CEP" htmlFor="cep">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex-1">
                <TextInput
                  id="cep"
                  name="cep"
                  value={formData.cep}
                  onChange={atualizarCep}
                  placeholder="00000-000"
                />
              </div>

              <button
                type="button"
                onClick={buscarCep}
                disabled={consultandoCep}
                className="inline-flex items-center justify-center rounded-lg border border-blue-300 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-800 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {consultandoCep ? "Consultando..." : "Buscar CEP"}
              </button>
            </div>
          </FormField>

          <MensagemErro mensagem={erros?.cep?.[0]} />

          {statusCep && (
            <div
              role={statusCep.tipo === "erro" ? "alert" : "status"}
              className={
                statusCep.tipo === "sucesso"
                  ? "mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
                  : statusCep.tipo === "erro"
                  ? "mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
                  : "mt-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800"
              }
            >
              {statusCep.mensagem}
            </div>
          )}
        </div>

        <div>
          <FormField label="Logradouro" htmlFor="logradouro">
            <TextInput
              id="logradouro"
              name="logradouro"
              value={formData.logradouro}
              onChange={(v) => atualizarCampo("logradouro", v)}
            />
          </FormField>
          <MensagemErro mensagem={erros?.logradouro?.[0]} />
        </div>

        <div>
          <FormField label="Número" htmlFor="numero">
            <TextInput
              id="numero"
              name="numero"
              value={formData.numero}
              onChange={(v) => atualizarCampo("numero", v)}
            />
          </FormField>
          <MensagemErro mensagem={erros?.numero?.[0]} />
        </div>

        <div>
          <FormField label="Complemento" htmlFor="complemento">
            <TextInput
              id="complemento"
              name="complemento"
              value={formData.complemento}
              onChange={(v) => atualizarCampo("complemento", v)}
            />
          </FormField>
          <MensagemErro mensagem={erros?.complemento?.[0]} />
        </div>

        <div>
          <FormField label="Bairro" htmlFor="bairro">
            <TextInput
              id="bairro"
              name="bairro"
              value={formData.bairro}
              onChange={(v) => atualizarCampo("bairro", v)}
            />
          </FormField>
          <MensagemErro mensagem={erros?.bairro?.[0]} />
        </div>

        <div>
          <FormField label="Cidade" htmlFor="cidade">
            <TextInput
              id="cidade"
              name="cidade"
              value={formData.cidade}
              onChange={(v) => atualizarCampo("cidade", v)}
            />
          </FormField>
          <MensagemErro mensagem={erros?.cidade?.[0]} />
        </div>

        <div>
          <FormField label="Estado" htmlFor="estado">
            <SelectInput
              id="estado"
              name="estado"
              value={formData.estado}
              onChange={(v) => atualizarCampo("estado", v)}
              options={estadosBrasil}
              placeholder="Selecione o estado"
            />
          </FormField>
          <MensagemErro mensagem={erros?.estado?.[0]} />
        </div>
      </div>
    </section>
  );
}