"use client";

import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";

type FotoVistoria = {
  id: string;
  nomeArquivo: string;
  arquivo: string;
  legenda: string | null;
  ordem: number;
  tipoMime: string | null;
  tamanho: number | null;
  origemImagem: string;
  criadoEm: string;
};

type AmbienteDisponivel = {
  id: string;
  nome: string;
};

type Props = {
  vistoriaId: string;
  ambienteId?: string | null;
  ambientesDisponiveis?: AmbienteDisponivel[];
  fotos: FotoVistoria[];
  tituloGaleria?: string;
  descricaoGaleria?: string;
  descricaoEstadoVazio?: string;
};

type ArquivoSelecionado = {
  arquivo: File;
  urlPreview: string;
};

type RespostaApi = {
  sucesso?: boolean;
  mensagem?: string;
  detalhes?: string[];
  foto?: {
    id: string;
    legenda: string | null;
    ambienteId: string | null;
  };
};

const TIPOS_PERMITIDOS = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const TAMANHO_MAXIMO = 4 * 1024 * 1024;
const QUANTIDADE_MAXIMA = 20;

function formatarData(data: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(data));
}

function formatarTamanho(
  tamanho?: number | null,
) {
  if (!tamanho || tamanho <= 0) {
    return "Tamanho não informado";
  }

  if (tamanho < 1024) {
    return `${tamanho} B`;
  }

  if (tamanho < 1024 * 1024) {
    return `${(
      tamanho / 1024
    ).toLocaleString("pt-BR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    })} KB`;
  }

  return `${(
    tamanho /
    (1024 * 1024)
  ).toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  })} MB`;
}

export default function GerenciadorFotos({
  vistoriaId,
  ambienteId = null,
  ambientesDisponiveis = [],
  fotos,
  tituloGaleria = "Fotos da vistoria",
  descricaoGaleria = "Use os botões Subir e Descer para definir a ordem das fotos. Essa sequência poderá ser usada nos relatórios e laudos.",
  descricaoEstadoVazio = "Selecione as imagens acima para iniciar o registro fotográfico desta vistoria.",
}: Props) {
  const [origemImagem, setOrigemImagem] =
    useState("ORIGINAL");
  const router = useRouter();

  const inputRef =
    useRef<HTMLInputElement>(null);

  const [
    arquivosSelecionados,
    setArquivosSelecionados,
  ] = useState<ArquivoSelecionado[]>([]);

  const [enviando, setEnviando] =
    useState(false);

  const [
    fotoExcluindoId,
    setFotoExcluindoId,
  ] = useState<string | null>(null);

  const [
    fotoEditandoId,
    setFotoEditandoId,
  ] = useState<string | null>(null);

  const [
    legendaEmEdicao,
    setLegendaEmEdicao,
  ] = useState("");

  const [
    salvandoLegenda,
    setSalvandoLegenda,
  ] = useState(false);

  const [
    fotoMovendoId,
    setFotoMovendoId,
  ] = useState<string | null>(null);

  const [
    ambienteDestinoPorFoto,
    setAmbienteDestinoPorFoto,
  ] = useState<Record<string, string>>({});

  const [mensagemErro, setMensagemErro] =
    useState("");

  const [
    mensagemSucesso,
    setMensagemSucesso,
  ] = useState("");

  const [
    fotosOrdenadas,
    setFotosOrdenadas,
  ] = useState<FotoVistoria[]>(fotos);

  const [
    salvandoOrdem,
    setSalvandoOrdem,
  ] = useState(false);

  useEffect(() => {
    setFotosOrdenadas(fotos);
  }, [fotos]);

  useEffect(() => {
    return () => {
      arquivosSelecionados.forEach(
        (item) => {
          URL.revokeObjectURL(
            item.urlPreview,
          );
        },
      );
    };
  }, [arquivosSelecionados]);

  function limparMensagens() {
    setMensagemErro("");
    setMensagemSucesso("");
  }

  function limparSelecao() {
    arquivosSelecionados.forEach(
      (item) => {
        URL.revokeObjectURL(
          item.urlPreview,
        );
      },
    );

    setArquivosSelecionados([]);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function selecionarArquivos(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    limparMensagens();

    const selecionados = Array.from(
      event.target.files ?? [],
    );

    if (selecionados.length === 0) {
      return;
    }

    if (
      arquivosSelecionados.length +
        selecionados.length >
      QUANTIDADE_MAXIMA
    ) {
      setMensagemErro(
        `Selecione no máximo ${QUANTIDADE_MAXIMA} imagens por envio.`,
      );

      event.target.value = "";
      return;
    }

    const erros: string[] = [];

    for (const arquivo of selecionados) {
      if (
        !TIPOS_PERMITIDOS.includes(
          arquivo.type,
        )
      ) {
        erros.push(
          `"${arquivo.name}" não é JPG, PNG ou WEBP.`,
        );
      }

      if (
        arquivo.size >
        TAMANHO_MAXIMO
      ) {
        erros.push(
          `"${arquivo.name}" ultrapassa o limite de 4 MB.`,
        );
      }
    }

    if (erros.length > 0) {
      setMensagemErro(erros.join(" "));
      event.target.value = "";
      return;
    }

    const novosArquivos =
      selecionados.map((arquivo) => ({
        arquivo,
        urlPreview:
          URL.createObjectURL(arquivo),
      }));

    setArquivosSelecionados(
      (atuais) => [
        ...atuais,
        ...novosArquivos,
      ],
    );

    event.target.value = "";
  }

  function removerArquivoSelecionado(
    indiceRemover: number,
  ) {
    setArquivosSelecionados(
      (atuais) => {
        const itemRemovido =
          atuais[indiceRemover];

        if (itemRemovido) {
          URL.revokeObjectURL(
            itemRemovido.urlPreview,
          );
        }

        return atuais.filter(
          (_, indice) =>
            indice !== indiceRemover,
        );
      },
    );
  }

  async function enviarFotos(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      enviando ||
      arquivosSelecionados.length === 0
    ) {
      return;
    }

    setEnviando(true);
    limparMensagens();

    const formData = new FormData();

    formData.append(
      "origemImagem",
      origemImagem,
    );

    arquivosSelecionados.forEach(
      ({ arquivo }) => {
        formData.append("fotos", arquivo);
      },
    );

    if (ambienteId) {
      formData.append(
        "ambienteId",
        ambienteId,
      );
    }

    try {
      const resposta = await fetch(
        `/api/vistorias/${vistoriaId}/fotos`,
        {
          method: "POST",
          body: formData,
        },
      );

      const dados =
        (await resposta.json()) as RespostaApi;

      if (!resposta.ok) {
        const detalhes =
          dados.detalhes?.length
            ? ` ${dados.detalhes.join(" ")}`
            : "";

        throw new Error(
          `${
            dados.mensagem ??
            "Não foi possível enviar as fotos."
          }${detalhes}`,
        );
      }

      setMensagemSucesso(
        dados.mensagem ??
          "Fotos adicionadas com sucesso.",
      );

      limparSelecao();
      router.refresh();
    } catch (erro) {
      setMensagemErro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível enviar as fotos.",
      );
    } finally {
      setEnviando(false);
    }
  }

  async function salvarNovaOrdem(
    novaOrdem: FotoVistoria[],
    ordemAnterior: FotoVistoria[],
  ) {
    setSalvandoOrdem(true);
    limparMensagens();

    try {
      const resposta = await fetch(
        `/api/vistorias/${vistoriaId}/fotos/ordem`,
        {
          method: "PATCH",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            fotoIds: novaOrdem.map(
              (foto) => foto.id,
            ),
            ambienteId,
          }),
        },
      );

      const dados =
        (await resposta.json()) as RespostaApi;

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem ??
            "Não foi possível salvar a nova ordem.",
        );
      }

      setMensagemSucesso(
        dados.mensagem ??
          "Ordem das fotos atualizada com sucesso.",
      );

      router.refresh();
    } catch (erro) {
      setFotosOrdenadas(
        ordemAnterior,
      );

      setMensagemErro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível salvar a nova ordem.",
      );
    } finally {
      setSalvandoOrdem(false);
    }
  }

  function moverFoto(
    indiceAtual: number,
    direcao: "subir" | "descer",
  ) {
    if (
      salvandoOrdem ||
      salvandoLegenda ||
      fotoExcluindoId ||
      fotoEditandoId
    ) {
      return;
    }

    const indiceDestino =
      direcao === "subir"
        ? indiceAtual - 1
        : indiceAtual + 1;

    if (
      indiceDestino < 0 ||
      indiceDestino >=
        fotosOrdenadas.length
    ) {
      return;
    }

    const ordemAnterior = [
      ...fotosOrdenadas,
    ];

    const novaOrdem = [
      ...fotosOrdenadas,
    ];

    [
      novaOrdem[indiceAtual],
      novaOrdem[indiceDestino],
    ] = [
      novaOrdem[indiceDestino],
      novaOrdem[indiceAtual],
    ];

    const novaOrdemNormalizada =
      novaOrdem.map(
        (foto, indice) => ({
          ...foto,
          ordem: indice,
        }),
      );

    setFotosOrdenadas(
      novaOrdemNormalizada,
    );

    void salvarNovaOrdem(
      novaOrdemNormalizada,
      ordemAnterior,
    );
  }

  function iniciarEdicaoLegenda(
    foto: FotoVistoria,
  ) {
    if (
      fotoExcluindoId ||
      salvandoLegenda
    ) {
      return;
    }

    limparMensagens();

    setFotoEditandoId(foto.id);
    setLegendaEmEdicao(
      foto.legenda ?? "",
    );
  }

  function cancelarEdicaoLegenda() {
    if (salvandoLegenda) {
      return;
    }

    setFotoEditandoId(null);
    setLegendaEmEdicao("");
  }

  async function salvarLegenda(
    foto: FotoVistoria,
  ) {
    if (
      salvandoLegenda ||
      fotoExcluindoId
    ) {
      return;
    }

    setSalvandoLegenda(true);
    limparMensagens();

    try {
      const resposta = await fetch(
        `/api/vistorias/${vistoriaId}/fotos/${foto.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            legenda: legendaEmEdicao,
          }),
        },
      );

      const dados =
        (await resposta.json()) as RespostaApi;

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem ??
            "Não foi possível atualizar a legenda.",
        );
      }

      setMensagemSucesso(
        dados.mensagem ??
          "Legenda atualizada com sucesso.",
      );

      setFotoEditandoId(null);
      setLegendaEmEdicao("");

      router.refresh();
    } catch (erro) {
      setMensagemErro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível atualizar a legenda.",
      );
    } finally {
      setSalvandoLegenda(false);
    }
  }

  async function moverFotoParaAmbiente(
    foto: FotoVistoria,
  ) {
    const novoAmbienteId =
      ambienteDestinoPorFoto[foto.id];

    if (
      !novoAmbienteId ||
      novoAmbienteId === ambienteId ||
      fotoMovendoId ||
      fotoExcluindoId ||
      salvandoLegenda ||
      salvandoOrdem
    ) {
      return;
    }

    setFotoMovendoId(foto.id);
    limparMensagens();

    try {
      const resposta = await fetch(
        `/api/vistorias/${vistoriaId}/fotos/${foto.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            ambienteId: novoAmbienteId,
          }),
        },
      );

      const dados =
        (await resposta.json()) as RespostaApi;

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem ??
            "Não foi possível mover a foto.",
        );
      }

      setMensagemSucesso(
        dados.mensagem ??
          "Foto movida para o novo ambiente.",
      );

      setAmbienteDestinoPorFoto(
        (atuais) => {
          const proximos = { ...atuais };
          delete proximos[foto.id];
          return proximos;
        },
      );

      router.refresh();
    } catch (erro) {
      setMensagemErro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível mover a foto.",
      );
    } finally {
      setFotoMovendoId(null);
    }
  }
  async function excluirFoto(
    foto: FotoVistoria,
  ) {
    if (fotoExcluindoId) {
      return;
    }

    const confirmou = window.confirm(
      `Deseja excluir a foto "${foto.nomeArquivo}"? Essa ação não poderá ser desfeita.`,
    );

    if (!confirmou) {
      return;
    }

    setFotoExcluindoId(foto.id);
    limparMensagens();

    try {
      const resposta = await fetch(
        `/api/vistorias/${vistoriaId}/fotos/${foto.id}`,
        {
          method: "DELETE",
        },
      );

      const dados =
        (await resposta.json()) as RespostaApi;

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem ??
            "Não foi possível excluir a foto.",
        );
      }

      setMensagemSucesso(
        dados.mensagem ??
          "Foto excluída com sucesso.",
      );

      router.refresh();
    } catch (erro) {
      setMensagemErro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível excluir a foto.",
      );
    } finally {
      setFotoExcluindoId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Adicionar fotos
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Envie imagens JPG, PNG ou
            WEBP, com até 4 MB cada. É
            possível enviar até 20 imagens
            por vez.
          </p>
        </div>

        <form
          onSubmit={enviarFotos}
          className="mt-6 space-y-5"
        >
          <div className="max-w-md">
            <label htmlFor="origemImagem" className="block text-sm font-medium text-slate-700">
              Natureza das imagens selecionadas
            </label>
            <select
              id="origemImagem"
              value={origemImagem}
              onChange={(evento) => setOrigemImagem(evento.target.value)}
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
            >
              <option value="ORIGINAL">Registro original, sem tratamento generativo</option>
              <option value="TRATADA_IA">Cópia tratada por IA para apoio visual</option>
              <option value="TRATADA_CONVENCIONAL">Cópia com ajuste convencional</option>
            </select>
            <p className="mt-1 text-xs text-slate-500">
              Cópias tratadas complementam, mas não substituem, os registros originais preservados.
            </p>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={selecionarArquivos}
            className="hidden"
          />

          <button
            type="button"
            onClick={() =>
              inputRef.current?.click()
            }
            disabled={enviando}
            className="inline-flex items-center justify-center rounded-lg border border-blue-600 px-4 py-2.5 font-medium text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Selecionar imagens
          </button>

          {mensagemErro ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {mensagemErro}
            </div>
          ) : null}

          {mensagemSucesso ? (
            <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {mensagemSucesso}
            </div>
          ) : null}

          {arquivosSelecionados.length >
          0 ? (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-medium text-slate-700">
                  {
                    arquivosSelecionados.length
                  }{" "}
                  {arquivosSelecionados.length ===
                  1
                    ? "imagem selecionada"
                    : "imagens selecionadas"}
                </p>

                <button
                  type="button"
                  onClick={limparSelecao}
                  disabled={enviando}
                  className="text-left text-sm font-medium text-red-600 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Limpar seleção
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {arquivosSelecionados.map(
                  (item, indice) => (
                    <article
                      key={`${item.arquivo.name}-${item.arquivo.lastModified}-${indice}`}
                      className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                    >
                      <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                        <img
                          src={
                            item.urlPreview
                          }
                          alt={`Pré-visualização de ${item.arquivo.name}`}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="space-y-3 p-3">
                        <div>
                          <p
                            className="truncate text-sm font-medium text-slate-900"
                            title={
                              item.arquivo
                                .name
                            }
                          >
                            {
                              item.arquivo
                                .name
                            }
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {formatarTamanho(
                              item.arquivo
                                .size,
                            )}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            removerArquivoSelecionado(
                              indice,
                            )
                          }
                          disabled={enviando}
                          className="text-sm font-medium text-red-600 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Remover
                        </button>
                      </div>
                    </article>
                  ),
                )}
              </div>

              <button
                type="submit"
                disabled={
                  enviando ||
                  arquivosSelecionados.length ===
                    0
                }
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {enviando
                  ? "Enviando fotos..."
                  : `Enviar ${
                      arquivosSelecionados.length
                    } ${
                      arquivosSelecionados.length ===
                      1
                        ? "foto"
                        : "fotos"
                    }`}
              </button>
            </div>
          ) : null}
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {tituloGaleria}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {descricaoGaleria}
            </p>

            {fotosOrdenadas.length >
            1 ? (
              <p className="mt-2 text-xs font-medium text-blue-600">
                {salvandoOrdem
                  ? "Salvando nova ordem..."
                  : "A posição é salva automaticamente."}
              </p>
            ) : null}
          </div>

          <span className="inline-flex w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {fotosOrdenadas.length}{" "}
            {fotosOrdenadas.length === 1
              ? "foto"
              : "fotos"}
          </span>
        </div>

        {fotosOrdenadas.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-2xl shadow-sm">
              📷
            </div>

            <h3 className="mt-4 font-semibold text-slate-900">
              Nenhuma foto cadastrada
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {descricaoEstadoVazio}
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {fotosOrdenadas.map(
              (foto, indice) => (
                <article
                  key={foto.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                    <img
                      src={foto.arquivo}
                      alt={
                        foto.legenda?.trim() ||
                        `Foto ${indice + 1}`
                      }
                      className="h-full w-full object-cover"
                    />

                    <span className="absolute left-3 top-3 rounded-full bg-slate-950/75 px-2.5 py-1 text-xs font-semibold text-white">
                      Foto {indice + 1}
                    </span>
                  </div>

                  <div className="space-y-4 p-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Legenda
                      </p>

                      {fotoEditandoId ===
                      foto.id ? (
                        <div className="mt-2 space-y-3">
                          <textarea
                            value={
                              legendaEmEdicao
                            }
                            onChange={(
                              event,
                            ) =>
                              setLegendaEmEdicao(
                                event.target
                                  .value,
                              )
                            }
                            maxLength={500}
                            rows={3}
                            autoFocus
                            disabled={
                              salvandoLegenda
                            }
                            placeholder="Ex.: Parede com sinais de umidade"
                            className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                          />

                          <div className="flex items-center justify-between gap-3">
                            <span className="text-xs text-slate-500">
                              {
                                legendaEmEdicao.length
                              }
                              /500
                            </span>

                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={
                                  cancelarEdicaoLegenda
                                }
                                disabled={
                                  salvandoLegenda
                                }
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                Cancelar
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  salvarLegenda(
                                    foto,
                                  )
                                }
                                disabled={
                                  salvandoLegenda
                                }
                                className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {salvandoLegenda
                                  ? "Salvando..."
                                  : "Salvar"}
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-1 min-h-6 text-sm font-medium text-slate-900">
                          {foto.legenda?.trim() ||
                            "Sem legenda"}
                        </p>
                      )}
                    </div>

                    <dl className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <dt className="text-slate-500">
                          Incluída em
                        </dt>

                        <dd className="mt-1 font-medium text-slate-700">
                          {formatarData(
                            foto.criadoEm,
                          )}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-slate-500">
                          Tamanho
                        </dt>

                        <dd className="mt-1 font-medium text-slate-700">
                          {formatarTamanho(
                            foto.tamanho,
                          )}
                        </dd>
                      </div>

                      <div className="col-span-2">
                        <dt className="text-slate-500">
                          Arquivo original
                        </dt>

                        <dd
                          className="mt-1 truncate font-medium text-slate-700"
                          title={
                            foto.nomeArquivo
                          }
                        >
                          {
                            foto.nomeArquivo
                          }
                        </dd>
                      </div>
                    </dl>

                    {fotoEditandoId !==
                      foto.id &&
                    fotosOrdenadas.length >
                      1 ? (
                      <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
                        <button
                          type="button"
                          onClick={() =>
                            moverFoto(
                              indice,
                              "subir",
                            )
                          }
                          disabled={
                            indice === 0 ||
                            salvandoOrdem ||
                            salvandoLegenda ||
                            fotoExcluindoId !==
                              null
                          }
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          ↑ Subir
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            moverFoto(
                              indice,
                              "descer",
                            )
                          }
                          disabled={
                            indice ===
                              fotosOrdenadas.length -
                                1 ||
                            salvandoOrdem ||
                            salvandoLegenda ||
                            fotoExcluindoId !==
                              null
                          }
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          ↓ Descer
                        </button>
                      </div>
                    ) : null}

                    {fotoEditandoId !== foto.id &&
                    ambientesDisponiveis.some(
                      (item) =>
                        item.id !== ambienteId,
                    ) ? (
                      <div className="space-y-2 border-t border-slate-100 pt-4">
                        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Mover para outro ambiente
                        </label>

                        <div className="flex gap-2">
                          <select
                            value={
                              ambienteDestinoPorFoto[
                                foto.id
                              ] ?? ""
                            }
                            onChange={(event) =>
                              setAmbienteDestinoPorFoto(
                                (atuais) => ({
                                  ...atuais,
                                  [foto.id]:
                                    event.target.value,
                                }),
                              )
                            }
                            disabled={
                              fotoMovendoId !== null ||
                              fotoExcluindoId !== null ||
                              salvandoLegenda ||
                              salvandoOrdem
                            }
                            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <option value="">
                              Selecione o ambiente...
                            </option>

                            {ambientesDisponiveis
                              .filter(
                                (item) =>
                                  item.id !==
                                  ambienteId,
                              )
                              .map((item) => (
                                <option
                                  key={item.id}
                                  value={item.id}
                                >
                                  {item.nome}
                                </option>
                              ))}
                          </select>

                          <button
                            type="button"
                            onClick={() =>
                              void moverFotoParaAmbiente(
                                foto,
                              )
                            }
                            disabled={
                              !ambienteDestinoPorFoto[
                                foto.id
                              ] ||
                              fotoMovendoId !== null ||
                              fotoExcluindoId !== null ||
                              salvandoLegenda ||
                              salvandoOrdem
                            }
                            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {fotoMovendoId ===
                            foto.id
                              ? "Movendo..."
                              : "Mover"}
                          </button>
                        </div>
                      </div>
                    ) : null}
                    {fotoEditandoId !==
                    foto.id ? (
                      <div className="flex gap-2 border-t border-slate-100 pt-4">
                        <button
                          type="button"
                          onClick={() =>
                            iniciarEdicaoLegenda(
                              foto,
                            )
                          }
                          disabled={
                            fotoExcluindoId !==
                              null ||
                            salvandoLegenda
                          }
                          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Editar legenda
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            excluirFoto(foto)
                          }
                          disabled={
                            fotoExcluindoId !==
                              null ||
                            salvandoLegenda
                          }
                          className="flex-1 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {fotoExcluindoId ===
                          foto.id
                            ? "Excluindo..."
                            : "Excluir"}
                        </button>
                      </div>
                    ) : null}
                  </div>
                </article>
              ),
            )}
          </div>
        )}
      </section>
    </div>
  );
}
