import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

function campo(valor?: string | null) {
  return valor && valor.trim() !== ""
    ? valor
    : "Não informado";
}

function CampoDetalhe({
  label,
  valor,
}: {
  label: string;
  valor: string;
}) {
  return (
    <div>
      <dt className="text-sm font-medium text-slate-500">
        {label}
      </dt>

      <dd className="mt-1 whitespace-pre-line text-sm font-medium text-slate-900">
        {valor}
      </dd>
    </div>
  );
}

export default async function ClientePage({
  params,
}: Props) {
  await exigirSessaoPagina();

  const { id } = await params;

  const cliente =
    await prisma.cliente.findUnique({
      where: {
        id,
      },
    });

  if (!cliente) {
    notFound();
  }

  return (
    <AppLayout
      title="Detalhes do Cliente"
      subtitle={`${cliente.codigo} — ${cliente.nome}`}
      activeItem="Clientes"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {cliente.nome}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Código:{" "}
              <span className="font-semibold text-slate-700">
                {cliente.codigo}
              </span>
            </p>
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Link
              href="/clientes"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Voltar
            </Link>

            <Link
              href={`/clientes/${cliente.id}/editar`}
              className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              Editar cliente
            </Link>
          </div>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Dados do cliente
          </h3>

          <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <CampoDetalhe
              label="Tipo"
              valor={
                cliente.tipoPessoa ===
                "FISICA"
                  ? "Pessoa Física"
                  : "Pessoa Jurídica"
              }
            />

            <CampoDetalhe
              label="CPF/CNPJ"
              valor={campo(cliente.cpfCnpj)}
            />

            <CampoDetalhe
              label="RG"
              valor={campo(cliente.rg)}
            />

            <CampoDetalhe
              label="E-mail"
              valor={campo(cliente.email)}
            />

            <CampoDetalhe
              label="Telefone"
              valor={campo(cliente.telefone)}
            />

            <CampoDetalhe
              label="Celular"
              valor={campo(cliente.celular)}
            />

            <CampoDetalhe
              label="Status"
              valor={
                cliente.status === "ATIVO"
                  ? "Ativo"
                  : "Inativo"
              }
            />
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Endereço
          </h3>

          <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <CampoDetalhe
              label="CEP"
              valor={campo(cliente.cep)}
            />

            <CampoDetalhe
              label="Logradouro"
              valor={campo(
                cliente.logradouro,
              )}
            />

            <CampoDetalhe
              label="Número"
              valor={campo(cliente.numero)}
            />

            <CampoDetalhe
              label="Complemento"
              valor={campo(
                cliente.complemento,
              )}
            />

            <CampoDetalhe
              label="Bairro"
              valor={campo(cliente.bairro)}
            />

            <CampoDetalhe
              label="Cidade"
              valor={campo(cliente.cidade)}
            />

            <CampoDetalhe
              label="Estado"
              valor={campo(cliente.estado)}
            />
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-6 text-lg font-semibold text-slate-900">
            Observações
          </h3>

          <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
            {campo(cliente.observacoes)}
          </p>
        </section>
      </div>
    </AppLayout>
  );
}