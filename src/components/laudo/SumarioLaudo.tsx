type SumarioLaudoProps = {
  metodo: string | null | undefined;
};

function normalizarMetodo(
  metodo: string | null | undefined,
) {
  return (
    metodo
      ?.trim()
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") ?? ""
  );
}

export function SumarioLaudo({
  metodo,
}: SumarioLaudoProps) {
  const metodoNormalizado =
    normalizarMetodo(metodo);

  const metodoEvolutivo =
    metodoNormalizado.includes(
      "EVOLUTIVO",
    );

  const metodoInvolutivo =
    metodoNormalizado.includes(
      "INVOLUTIVO",
    );

  const itens = metodoEvolutivo
    ? [
        [
          "1",
          "Identificação da avaliação",
        ],
        [
          "2",
          "Identificação do solicitante",
        ],
        [
          "3",
          "Identificação do imóvel avaliando",
        ],
        [
          "4",
          "Objetivo e finalidade",
        ],
        [
          "5",
          "Metodologia",
        ],
        [
          "6",
          "Composição do valor",
        ],
        [
          "7",
          "Determinação do valor",
        ],
        [
          "8",
          "Conclusão",
        ],
        [
          "9",
          "Registro fotográfico",
        ],
        [
          "10",
          "Responsabilidade técnica",
        ],
      ]
    : metodoInvolutivo
      ? [
          [
            "1",
            "Identificação da avaliação",
          ],
          [
            "2",
            "Identificação do solicitante",
          ],
          [
            "3",
            "Identificação do imóvel avaliando",
          ],
          [
            "4",
            "Objetivo e finalidade",
          ],
          [
            "5",
            "Metodologia",
          ],
          [
            "6",
            "Pesquisa de mercado e empreendimento hipotético",
          ],
          [
            "7",
            "Memória de cálculo do Método Involutivo",
          ],
          [
            "8",
            "Determinação do valor pelo Método Involutivo",
          ],
          [
            "9",
            "Conclusão",
          ],
          [
            "10",
            "Registro fotográfico",
          ],
          [
            "11",
            "Responsabilidade técnica",
          ],
        ]
      : [
          [
            "1",
            "Identificação da avaliação",
          ],
          [
            "2",
            "Identificação do solicitante",
          ],
          [
            "3",
            "Identificação do imóvel avaliando",
          ],
          [
            "4",
            "Objetivo e finalidade",
          ],
          [
            "5",
            "Metodologia",
          ],
          [
            "6",
            "Pesquisa de mercado",
          ],
          [
            "7",
            "Tratamento estatístico",
          ],
          [
            "8",
            "Determinação do valor",
          ],
          [
            "9",
            "Conclusão",
          ],
          [
            "10",
            "Registro fotográfico",
          ],
          [
            "11",
            "Responsabilidade técnica",
          ],
        ];

  return (
    <section className="print:break-before-page">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-500">
        Organização do documento
      </p>

      <h2 className="mt-2 text-2xl font-black text-zinc-950">
        Sumário
      </h2>

      <ol className="mt-8 space-y-3">
        {itens.map(
          ([numero, titulo]) => (
            <li
              key={`${numero}-${titulo}`}
              className="flex items-end gap-3 text-sm"
            >
              <span className="font-bold text-zinc-900">
                {numero}
              </span>

              <span className="font-medium text-zinc-700">
                {titulo}
              </span>

              <span className="mb-1 flex-1 border-b border-dotted border-zinc-400" />
            </li>
          ),
        )}
      </ol>
    </section>
  );
}