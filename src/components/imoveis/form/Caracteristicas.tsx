import FormField from "@/components/ui/FormField";
import SelectInput from "@/components/ui/SelectInput";
import TextInput from "@/components/ui/TextInput";
import {
  estadosConservacao,
  padroesConstrutivos,
} from "./constantes";
import MensagemErro from "./MensagemErro";
import type {
  AtualizarCampo,
  ErrosFormulario,
  ImovelFormData,
} from "./tipos";

type CaracteristicasProps = {
  formData: ImovelFormData;
  erros?: ErrosFormulario;
  atualizarCampo: AtualizarCampo;
};

export default function Caracteristicas({
  formData,
  erros,
  atualizarCampo,
}: CaracteristicasProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="mb-6 text-lg font-semibold text-slate-900">
        Características
      </h3>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <FormField label="Quartos" htmlFor="quartos">
            <TextInput
              id="quartos"
              name="quartos"
              value={formData.quartos}
              onChange={(valor) =>
                atualizarCampo("quartos", valor)
              }
              placeholder="0"
            />
          </FormField>

          <MensagemErro mensagem={erros?.quartos?.[0]} />
        </div>

        <div>
          <FormField label="Suítes" htmlFor="suites">
            <TextInput
              id="suites"
              name="suites"
              value={formData.suites}
              onChange={(valor) =>
                atualizarCampo("suites", valor)
              }
              placeholder="0"
            />
          </FormField>

          <MensagemErro mensagem={erros?.suites?.[0]} />
        </div>

        <div>
          <FormField label="Banheiros" htmlFor="banheiros">
            <TextInput
              id="banheiros"
              name="banheiros"
              value={formData.banheiros}
              onChange={(valor) =>
                atualizarCampo("banheiros", valor)
              }
              placeholder="0"
            />
          </FormField>

          <MensagemErro
            mensagem={erros?.banheiros?.[0]}
          />
        </div>

        <div>
          <FormField label="Vagas" htmlFor="vagas">
            <TextInput
              id="vagas"
              name="vagas"
              value={formData.vagas}
              onChange={(valor) =>
                atualizarCampo("vagas", valor)
              }
              placeholder="0"
            />
          </FormField>

          <MensagemErro mensagem={erros?.vagas?.[0]} />
        </div>

        <div>
          <FormField
            label="Ano de construção"
            htmlFor="anoConstrucao"
          >
            <TextInput
              id="anoConstrucao"
              name="anoConstrucao"
              value={formData.anoConstrucao}
              onChange={(valor) =>
                atualizarCampo("anoConstrucao", valor)
              }
              placeholder="Ex.: 2018"
            />
          </FormField>

          <MensagemErro
            mensagem={erros?.anoConstrucao?.[0]}
          />
        </div>

        <div>
          <FormField
            label="Padrão construtivo"
            htmlFor="padraoConstrutivo"
          >
            <SelectInput
              id="padraoConstrutivo"
              name="padraoConstrutivo"
              value={formData.padraoConstrutivo}
              onChange={(valor) =>
                atualizarCampo("padraoConstrutivo", valor)
              }
              options={padroesConstrutivos}
              placeholder="Selecione o padrão"
            />
          </FormField>

          <MensagemErro
            mensagem={erros?.padraoConstrutivo?.[0]}
          />
        </div>

        <div>
          <FormField
            label="Estado de conservação"
            htmlFor="conservacao"
          >
            <SelectInput
              id="conservacao"
              name="conservacao"
              value={formData.conservacao}
              onChange={(valor) =>
                atualizarCampo("conservacao", valor)
              }
              options={estadosConservacao}
              placeholder="Selecione a conservação"
            />
          </FormField>

          <MensagemErro
            mensagem={erros?.conservacao?.[0]}
          />
        </div>
      </div>
    </section>
  );
}