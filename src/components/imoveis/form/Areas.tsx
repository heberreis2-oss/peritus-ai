import FormField from "@/components/ui/FormField";
import TextInput from "@/components/ui/TextInput";
import MensagemErro from "./MensagemErro";
import type {
  AtualizarCampo,
  ErrosFormulario,
  ImovelFormData,
} from "./tipos";

type AreasProps = {
  formData: ImovelFormData;
  erros?: ErrosFormulario;
  atualizarCampo: AtualizarCampo;
};

export default function Areas({
  formData,
  erros,
  atualizarCampo,
}: AreasProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="mb-6 text-lg font-semibold text-slate-900">
        Áreas
      </h3>

      <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <FormField
            label="Área do terreno (m²)"
            htmlFor="areaTerreno"
          >
            <TextInput
              id="areaTerreno"
              name="areaTerreno"
              value={formData.areaTerreno}
              onChange={(valor) =>
                atualizarCampo("areaTerreno", valor)
              }
              placeholder="Ex.: 300,00"
            />
          </FormField>

          <MensagemErro
            mensagem={erros?.areaTerreno?.[0]}
          />
        </div>

        <div>
          <FormField
            label="Área construída (m²)"
            htmlFor="areaConstruida"
          >
            <TextInput
              id="areaConstruida"
              name="areaConstruida"
              value={formData.areaConstruida}
              onChange={(valor) =>
                atualizarCampo("areaConstruida", valor)
              }
              placeholder="Ex.: 180,00"
            />
          </FormField>

          <MensagemErro
            mensagem={erros?.areaConstruida?.[0]}
          />
        </div>

        <div>
          <FormField
            label="Área privativa (m²)"
            htmlFor="areaPrivativa"
          >
            <TextInput
              id="areaPrivativa"
              name="areaPrivativa"
              value={formData.areaPrivativa}
              onChange={(valor) =>
                atualizarCampo("areaPrivativa", valor)
              }
              placeholder="Ex.: 120,00"
            />
          </FormField>

          <MensagemErro
            mensagem={erros?.areaPrivativa?.[0]}
          />
        </div>
      </div>
    </section>
  );
}