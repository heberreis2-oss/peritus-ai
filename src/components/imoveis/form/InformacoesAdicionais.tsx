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
        <div className="grid gap-5 sm:grid-cols-2">
          {[
            ["matricula", "Matrícula", "Ex.: 1.383"],
            ["cnm", "Código Nacional de Matrícula (CNM)", "Ex.: 000000.0.0000000-00"],
            ["cartorioRegistro", "Cartório de registro", "Ex.: 3º Registro de Imóveis"],
            ["titularDocumental", "Titular documental", "Nome constante da matrícula"],
            ["cadastroMunicipal", "Cadastro municipal", "Inscrição imobiliária ou cadastro do IPTU"],
          ].map(([campo, label, placeholder]) => (
            <div key={campo}>
              <FormField label={label} htmlFor={campo}>
                <input
                  id={campo}
                  name={campo}
                  value={formData[campo as keyof ImovelFormData]}
                  onChange={(evento) => atualizarCampo(campo as keyof Omit<ImovelFormData, "id">, evento.target.value)}
                  placeholder={placeholder}
                  className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </FormField>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-200 pt-5">
          <h4 className="font-semibold text-slate-900">Identificação cadastral e registral</h4>
          <p className="mt-1 text-sm text-slate-500">Registre os elementos exatamente como constam na matrícula, no IPTU ou no cadastro municipal.</p>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["zonaFiscal", "Zona fiscal", "Ex.: Zona 29"],
              ["quadra", "Quadra", "Ex.: 016"],
              ["lote", "Lote / data", "Ex.: Lote 02"],
              ["loteamento", "Loteamento", "Ex.: Vila Esperança - 2ª parte"],
            ].map(([campo, label, placeholder]) => (
              <FormField key={campo} label={label} htmlFor={campo}>
                <input id={campo} name={campo} value={formData[campo as keyof ImovelFormData]} onChange={(evento) => atualizarCampo(campo as keyof Omit<ImovelFormData, "id">, evento.target.value)} placeholder={placeholder} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
              </FormField>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-200 pt-5">
          <h4 className="font-semibold text-slate-900">Dimensões documentais do terreno</h4>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["testada", "Testada (m)"],
              ["fundos", "Fundos (m)"],
              ["lateralDireita", "Lateral direita (m)"],
              ["lateralEsquerda", "Lateral esquerda (m)"],
            ].map(([campo, label]) => (
              <FormField key={campo} label={label} htmlFor={campo}>
                <input id={campo} name={campo} inputMode="decimal" value={formData[campo as keyof ImovelFormData]} onChange={(evento) => atualizarCampo(campo as keyof Omit<ImovelFormData, "id">, evento.target.value)} placeholder="0,00" className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
              </FormField>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-200 pt-5">
          <h4 className="font-semibold text-slate-900">Averbações e composição das áreas</h4>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["areaConstrucaoPrincipal", "Construção principal (m²)"],
              ["areaConstrucaoComplementar", "Construção complementar (m²)"],
              ["areaAverbada", "Área total averbada (m²)"],
            ].map(([campo, label]) => (
              <FormField key={campo} label={label} htmlFor={campo}>
                <input id={campo} name={campo} inputMode="decimal" value={formData[campo as keyof ImovelFormData]} onChange={(evento) => atualizarCampo(campo as keyof Omit<ImovelFormData, "id">, evento.target.value)} placeholder="0,00" className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
              </FormField>
            ))}
            <FormField label="Número da averbação" htmlFor="numeroAverbacao">
              <input id="numeroAverbacao" name="numeroAverbacao" value={formData.numeroAverbacao} onChange={(evento) => atualizarCampo("numeroAverbacao", evento.target.value)} placeholder="Ex.: AV-3" className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
            </FormField>
            <FormField label="Data da averbação" htmlFor="dataAverbacao">
              <input id="dataAverbacao" name="dataAverbacao" type="date" value={formData.dataAverbacao} onChange={(evento) => atualizarCampo("dataAverbacao", evento.target.value)} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
            </FormField>
          </div>
        </div>

        <div>
          <FormField label="Conciliação entre matrícula, IPTU, cadastro e vistoria" htmlFor="conciliacaoDocumental">
            <TextArea id="conciliacaoDocumental" name="conciliacaoDocumental" value={formData.conciliacaoDocumental} onChange={(valor) => atualizarCampo("conciliacaoDocumental", valor)} placeholder="Informe coincidências, diferenças de endereço, lote, quadra, áreas e ocupação observada." rows={4} />
          </FormField>
        </div>

        <div>
          <FormField label="Gravames e situação documental informada" htmlFor="gravamesInformados">
            <TextArea
              id="gravamesInformados"
              name="gravamesInformados"
              value={formData.gravamesInformados}
              onChange={(valor) => atualizarCampo("gravamesInformados", valor)}
              placeholder="Informe ônus, averbações, divergências ou registre que não foram verificadas."
              rows={3}
            />
          </FormField>
        </div>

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
