import FormField from "@/components/ui/FormField";
import TextArea from "@/components/ui/TextArea";
import MensagemErro from "./MensagemErro";
import type {
  AtualizarCampo,
  ErrosFormulario,
  ImovelFormData,
} from "./tipos";

type InformacoesAdicionaisProps = {
  formData: ImovelFormData;
  erros?: ErrosFormulario;
  atualizarCampo: AtualizarCampo;
};

export default function InformacoesAdicionais({
  formData,
  erros,
  atualizarCampo,
}: InformacoesAdicionaisProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="mb-6 text-lg font-semibold text-slate-900">
        Informações adicionais
      </h3>

      <div className="space-y-5">
        <div>
          <FormField
            label="Descrição do imóvel"
            htmlFor="descricao"
          >
            <TextArea
              id="descricao"
              name="descricao"
              value={formData.descricao}
              onChange={(valor) =>
                atualizarCampo("descricao", valor)
              }
              placeholder="Descreva as principais características do imóvel..."
              rows={5}
            />
          </FormField>

          <MensagemErro
            mensagem={erros?.descricao?.[0]}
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
              placeholder="Informações adicionais..."
              rows={4}
            />
          </FormField>

          <MensagemErro
            mensagem={erros?.observacoes?.[0]}
          />
        </div>
      </div>
    </section>
  );
}