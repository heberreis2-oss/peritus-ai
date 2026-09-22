"use client";

import {
  useMemo,
  useState,
} from "react";

import { salvarResultadoAvaliacao } from "@/actions/conclusaoAvaliacao";

type Props = {
  avaliacaoId: string;
  valorCalculado: number;
  valorAdotadoAtual?: number | null;
  arredondamentoAtivoInicial?: boolean;
  limitePercentual?: number;
};

function formatarMoeda(
  valor: number,
) {
  return valor.toLocaleString(
    "pt-BR",
    {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  );
}

function formatarValorCampo(
  valor: number,
) {
  return valor.toLocaleString(
    "pt-BR",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      useGrouping: false,
    },
  );
}

function converterValorDigitado(
  valor: string,
) {
  const texto = valor
    .trim()
    .replace(/\s/g, "")
    .replace(/R\$/gi, "")
    .replace(/[^\d,.-]/g, "");

  if (!texto) {
    return null;
  }

  let normalizado = texto;

  if (
    normalizado.includes(",") &&
    normalizado.includes(".")
  ) {
    normalizado =
      normalizado
        .replace(/\./g, "")
        .replace(",", ".");
  } else if (
    normalizado.includes(",")
  ) {
    normalizado =
      normalizado.replace(
        ",",
        ".",
      );
  }

  const numero =
    Number(normalizado);

  return Number.isFinite(numero)
    ? numero
    : null;
}

export function ArredondamentoValorForm({
  avaliacaoId,
  valorCalculado,
  valorAdotadoAtual = null,
  arredondamentoAtivoInicial = false,
  limitePercentual = 1,
}: Props) {
  const [modo, setModo] =
    useState<
      "exato" | "arredondar"
    >(
      arredondamentoAtivoInicial
        ? "arredondar"
        : "exato",
    );

  const [
    valorPretendidoTexto,
    setValorPretendidoTexto,
  ] = useState(
    arredondamentoAtivoInicial &&
      valorAdotadoAtual !== null
      ? formatarValorCampo(
          valorAdotadoAtual,
        )
      : "",
  );

  const valorPretendido =
    useMemo(
      () =>
        converterValorDigitado(
          valorPretendidoTexto,
        ),
      [valorPretendidoTexto],
    );

  const diferenca =
    useMemo(() => {
      if (
        modo !== "arredondar" ||
        valorPretendido === null ||
        valorCalculado <= 0
      ) {
        return null;
      }

      const valor =
        valorPretendido -
        valorCalculado;

      const percentual =
        (valor /
          valorCalculado) *
        100;

      return {
        valor,
        percentual,
        percentualAbsoluto:
          Math.abs(percentual),
      };
    }, [
      modo,
      valorPretendido,
      valorCalculado,
    ]);

  const arredondamentoValido =
    modo === "exato" ||
    (
      valorPretendido !== null &&
      valorPretendido > 0 &&
      diferenca !== null &&
      diferenca.percentualAbsoluto <=
        limitePercentual
    );

  const limiteMinimo =
    valorCalculado *
    (1 - limitePercentual / 100);

  const limiteMaximo =
    valorCalculado *
    (1 + limitePercentual / 100);

  const action =
    salvarResultadoAvaliacao.bind(
      null,
      avaliacaoId,
    );

  return (
    <form
      action={action}
      className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50 p-4"
    >
      <div>
        <p className="text-sm font-bold text-zinc-900">
          Valor de mercado a adotar
        </p>

        <p className="mt-1 text-xs leading-5 text-zinc-600">
          O valor matemático é o padrão. O arredondamento é opcional e deve permanecer dentro de ±{limitePercentual}% do valor calculado.
        </p>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label
          className={`cursor-pointer rounded-lg border p-4 transition ${
            modo === "exato"
              ? "border-emerald-500 bg-emerald-50"
              : "border-zinc-200 bg-white hover:bg-zinc-50"
          }`}
        >
          <div className="flex items-start gap-3">
            <input
              type="radio"
              name="modoValor"
              value="exato"
              checked={
                modo === "exato"
              }
              onChange={() =>
                setModo("exato")
              }
              className="mt-1"
            />

            <div>
              <p className="text-sm font-semibold text-zinc-900">
                Usar valor exato
              </p>

              <p className="mt-1 text-sm text-zinc-700">
                {formatarMoeda(
                  valorCalculado,
                )}
              </p>

              <p className="mt-1 text-xs text-zinc-500">
                Mantém exatamente o resultado matemático.
              </p>
            </div>
          </div>
        </label>

        <label
          className={`cursor-pointer rounded-lg border p-4 transition ${
            modo === "arredondar"
              ? "border-blue-500 bg-blue-50"
              : "border-zinc-200 bg-white hover:bg-zinc-50"
          }`}
        >
          <div className="flex items-start gap-3">
            <input
              type="radio"
              name="modoValor"
              value="arredondar"
              checked={
                modo ===
                "arredondar"
              }
              onChange={() =>
                setModo(
                  "arredondar",
                )
              }
              className="mt-1"
            />

            <div>
              <p className="text-sm font-semibold text-zinc-900">
                Arredondar valor
              </p>

              <p className="mt-1 text-xs text-zinc-500">
                O avaliador escolhe o valor final, dentro da trava permitida.
              </p>
            </div>
          </div>
        </label>
      </div>

      {modo === "arredondar" ? (
        <div className="mt-4 rounded-lg border border-blue-200 bg-white p-4">
          <label className="block">
            <span className="text-sm font-semibold text-zinc-800">
              Valor pretendido
            </span>

            <input
              type="text"
              name="valorPretendido"
              inputMode="decimal"
              value={
                valorPretendidoTexto
              }
              onChange={(event) =>
                setValorPretendidoTexto(
                  event.target.value,
                )
              }
              placeholder="Ex.: 380.000,00"
              className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              required
            />
          </label>

          <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
            <div className="rounded-md bg-zinc-100 px-3 py-2 text-zinc-700">
              <span className="font-semibold">
                Menor valor permitido:
              </span>{" "}
              {formatarMoeda(
                limiteMinimo,
              )}
            </div>

            <div className="rounded-md bg-zinc-100 px-3 py-2 text-zinc-700">
              <span className="font-semibold">
                Maior valor permitido:
              </span>{" "}
              {formatarMoeda(
                limiteMaximo,
              )}
            </div>
          </div>

          {diferenca ? (
            <div
              className={`mt-3 rounded-lg border p-3 text-sm ${
                arredondamentoValido
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-red-200 bg-red-50 text-red-900"
              }`}
            >
              <p className="font-semibold">
                Diferença:{" "}
                {diferenca.percentual >
                0
                  ? "+"
                  : ""}
                {diferenca.percentual.toLocaleString(
                  "pt-BR",
                  {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  },
                )}
                %
              </p>

              <p className="mt-1 text-xs">
                {arredondamentoValido
                  ? `Dentro do limite de ±${limitePercentual}%. O valor pode ser adotado.`
                  : `Fora do limite de ±${limitePercentual}%. O PERITUS não permite confirmar este valor como arredondamento.`}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={
            !arredondamentoValido
          }
          className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600"
        >
          {modo === "exato"
            ? "Adotar valor exato"
            : "Adotar valor arredondado"}
        </button>

        {modo ===
        "arredondar" ? (
          <p className="text-xs text-zinc-500">
            A validação também é feita no servidor.
          </p>
        ) : null}
      </div>
    </form>
  );
}