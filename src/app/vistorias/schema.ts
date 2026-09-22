export const statusVistoriaOptions = [
    {
      value: "AGENDADA",
      label: "Agendada",
    },
    {
      value: "EM_ANDAMENTO",
      label: "Em andamento",
    },
    {
      value: "REALIZADA",
      label: "Realizada",
    },
    {
      value: "CANCELADA",
      label: "Cancelada",
    },
  ] as const;
  
  export type StatusVistoriaValue =
    (typeof statusVistoriaOptions)[number]["value"];
  
  export type VistoriaFormValues = {
    titulo: string;
    imovelId: string;
    avaliacaoId: string;
    dataAgendada: string;
    dataRealizada: string;
    responsavelTecnico: string;
    registroProfissional: string;
    acompanhante: string;
    telefoneAcompanhante: string;
    condicoesAcesso: string;
    estadoConservacao: string;
    infraestrutura: string;
    caracteristicasObservadas: string;
    anotacoesTecnicas: string;
    observacoes: string;
    status: StatusVistoriaValue;
  };
  
  export type VistoriaFormErrors = Partial<
    Record<keyof VistoriaFormValues | "form", string>
  >;
  
  export type VistoriaFormState = {
    success: boolean;
    message: string;
    errors: VistoriaFormErrors;
    values?: VistoriaFormValues;
  };
  
  export const vistoriaInitialState: VistoriaFormState = {
    success: false,
    message: "",
    errors: {},
  };
  
  export const vistoriaInitialValues: VistoriaFormValues = {
    titulo: "",
    imovelId: "",
    avaliacaoId: "",
    dataAgendada: "",
    dataRealizada: "",
    responsavelTecnico: "",
    registroProfissional: "",
    acompanhante: "",
    telefoneAcompanhante: "",
    condicoesAcesso: "",
    estadoConservacao: "",
    infraestrutura: "",
    caracteristicasObservadas: "",
    anotacoesTecnicas: "",
    observacoes: "",
    status: "AGENDADA",
  };
  
  function obterTexto(formData: FormData, campo: string) {
    const valor = formData.get(campo);
  
    if (typeof valor !== "string") {
      return "";
    }
  
    return valor.trim();
  }
  
  function statusVistoriaValido(
    valor: string,
  ): valor is StatusVistoriaValue {
    return statusVistoriaOptions.some(
      (opcao) => opcao.value === valor,
    );
  }
  
  function dataValida(valor: string) {
    if (!valor) {
      return true;
    }
  
    const data = new Date(valor);
  
    return !Number.isNaN(data.getTime());
  }
  
  export function extrairVistoriaFormValues(
    formData: FormData,
  ): VistoriaFormValues {
    const statusRecebido = obterTexto(formData, "status");
  
    return {
      titulo: obterTexto(formData, "titulo"),
      imovelId: obterTexto(formData, "imovelId"),
      avaliacaoId: obterTexto(formData, "avaliacaoId"),
      dataAgendada: obterTexto(formData, "dataAgendada"),
      dataRealizada: obterTexto(formData, "dataRealizada"),
      responsavelTecnico: obterTexto(
        formData,
        "responsavelTecnico",
      ),
      registroProfissional: obterTexto(
        formData,
        "registroProfissional",
      ),
      acompanhante: obterTexto(formData, "acompanhante"),
      telefoneAcompanhante: obterTexto(
        formData,
        "telefoneAcompanhante",
      ),
      condicoesAcesso: obterTexto(
        formData,
        "condicoesAcesso",
      ),
      estadoConservacao: obterTexto(
        formData,
        "estadoConservacao",
      ),
      infraestrutura: obterTexto(
        formData,
        "infraestrutura",
      ),
      caracteristicasObservadas: obterTexto(
        formData,
        "caracteristicasObservadas",
      ),
      anotacoesTecnicas: obterTexto(
        formData,
        "anotacoesTecnicas",
      ),
      observacoes: obterTexto(formData, "observacoes"),
      status: statusVistoriaValido(statusRecebido)
        ? statusRecebido
        : "AGENDADA",
    };
  }
  
  export function validarVistoriaFormValues(
    values: VistoriaFormValues,
  ) {
    const errors: VistoriaFormErrors = {};
  
    if (!values.titulo) {
      errors.titulo = "Informe o título da vistoria.";
    } else if (values.titulo.length < 3) {
      errors.titulo =
        "O título deve possuir pelo menos 3 caracteres.";
    } else if (values.titulo.length > 160) {
      errors.titulo =
        "O título deve possuir no máximo 160 caracteres.";
    }
  
    if (!values.imovelId) {
      errors.imovelId = "Selecione o imóvel da vistoria.";
    }
  
    if (!dataValida(values.dataAgendada)) {
      errors.dataAgendada =
        "Informe uma data agendada válida.";
    }
  
    if (!dataValida(values.dataRealizada)) {
      errors.dataRealizada =
        "Informe uma data de realização válida.";
    }
  
    if (
      values.dataAgendada &&
      values.dataRealizada &&
      dataValida(values.dataAgendada) &&
      dataValida(values.dataRealizada)
    ) {
      const dataAgendada = new Date(values.dataAgendada);
      const dataRealizada = new Date(values.dataRealizada);
  
      if (dataRealizada.getTime() < dataAgendada.getTime()) {
        errors.dataRealizada =
          "A data realizada não pode ser anterior à data agendada.";
      }
    }
  
    if (values.responsavelTecnico.length > 160) {
      errors.responsavelTecnico =
        "O responsável técnico deve possuir no máximo 160 caracteres.";
    }
  
    if (values.registroProfissional.length > 80) {
      errors.registroProfissional =
        "O registro profissional deve possuir no máximo 80 caracteres.";
    }
  
    if (values.acompanhante.length > 160) {
      errors.acompanhante =
        "O acompanhante deve possuir no máximo 160 caracteres.";
    }
  
    if (values.telefoneAcompanhante.length > 30) {
      errors.telefoneAcompanhante =
        "O telefone deve possuir no máximo 30 caracteres.";
    }
  
    if (!statusVistoriaValido(values.status)) {
      errors.status = "Selecione um status válido.";
    }
  
    return {
      valido: Object.keys(errors).length === 0,
      errors,
    };
  }
  
  export function converterDataOpcional(valor: string) {
    if (!valor) {
      return null;
    }
  
    return new Date(valor);
  }
  
  export function converterTextoOpcional(valor: string) {
    return valor || null;
  }
  
  export function formatarDataParaInput(
    data: Date | string | null | undefined,
  ) {
    if (!data) {
      return "";
    }
  
    const valor = data instanceof Date ? data : new Date(data);
  
    if (Number.isNaN(valor.getTime())) {
      return "";
    }
  
    const ano = valor.getUTCFullYear();
    const mes = String(valor.getUTCMonth() + 1).padStart(2, "0");
    const dia = String(valor.getUTCDate()).padStart(2, "0");
    const hora = String(valor.getUTCHours()).padStart(2, "0");
    const minuto = String(valor.getUTCMinutes()).padStart(2, "0");
  
    return `${ano}-${mes}-${dia}T${hora}:${minuto}`;
  }