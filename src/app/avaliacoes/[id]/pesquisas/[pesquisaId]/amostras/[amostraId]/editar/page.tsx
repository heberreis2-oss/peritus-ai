import { obterAmostraMercado } from "@/actions/amostraMercado";
import AmostraForm from "@/components/pesquisas/AmostraForm";
import FatoresHomogeneizacao from "@/components/pesquisas/FatoresHomogeneizacao";
import Link from "next/link";
import { notFound } from "next/navigation";

type EditarAmostraPageProps = {
  params: Promise<{
    id: string;
    pesquisaId: string;
    amostraId: string;
  }>;
};

type ValorNumerico =
  | number
  | {
      toNumber(): number;
    }
  | null;

function formatarNumero(
  valor: ValorNumerico,
  casasDecimais = 2,
) {
  if (valor === null) {
    return "";
  }

  const numero =
    typeof valor === "number"
      ? valor
      : valor.toNumber();

  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: casasDecimais,
    maximumFractionDigits: casasDecimais,
  }).format(numero);
}

export default async function EditarAmostraPage({
  params,
}: EditarAmostraPageProps) {
  const {
    id: avaliacaoId,
    pesquisaId,
    amostraId,
  } = await params;

  const amostra =
    await obterAmostraMercado(
      amostraId,
      pesquisaId,
      avaliacaoId,
    );

  if (!amostra) {
    notFound();
  }

  const voltarUrl =
    `/avaliacoes/${avaliacaoId}` +
    `/pesquisas/${pesquisaId}`;

  const codigoAvaliacao =
    amostra.pesquisa.avaliacao
      ?.codigo ?? "Avaliação";

  const fatores =
    amostra.fatoresHomogeneizacao.map(
      (fator) => ({
        id: fator.id,
        codigo: fator.codigo,
        nome: fator.nome,
        valor: fator.valor.toString(),
        ordem: fator.ordem,
        observacoes: fator.observacoes,
      }),
    );

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header>
        <Link
          href={voltarUrl}
          className="text-sm font-medium text-blue-700 transition hover:text-blue-800"
        >
          ← Voltar para a pesquisa
        </Link>

        <div className="mt-4">
          <p className="text-sm font-medium text-slate-500">
            {codigoAvaliacao}
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Editar amostra
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {amostra.pesquisa.titulo}
          </p>
        </div>
      </header>

      <AmostraForm
        avaliacaoId={avaliacaoId}
        pesquisaId={pesquisaId}
        amostraId={amostraId}
        modo="editar"
        valoresIniciais={{
          fonte: amostra.fonte ?? "",
          endereco:
            amostra.endereco ?? "",
          bairro: amostra.bairro ?? "",
          cidade: amostra.cidade ?? "",
          estado: amostra.estado ?? "",
          tipoImovel:
            amostra.tipoImovel ?? "",

          area: formatarNumero(
            amostra.area,
          ),

          valorOferta: formatarNumero(
            amostra.valorOferta,
          ),

          valorMetroQuadrado:
            formatarNumero(
              amostra.valorMetroQuadrado,
            ),

          fatorOferta: formatarNumero(
            amostra.fatorOferta,
            4,
          ),

          valorHomogeneizado:
            formatarNumero(
              amostra.valorHomogeneizado,
            ),

          link: amostra.link ?? "",

          telefoneContato:
            amostra.telefoneContato ?? "",

          observacoes:
            amostra.observacoes ?? "",
        }}
      />

      <FatoresHomogeneizacao
        avaliacaoId={avaliacaoId}
        pesquisaId={pesquisaId}
        amostraId={amostraId}
        fatores={fatores}
      />
    </main>
  );
}