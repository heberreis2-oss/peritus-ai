import { notFound } from "next/navigation";
import Link from "next/link";

import { prisma } from "@/lib/prisma";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

function campo(valor?: string | null) {
  return valor && valor.trim() !== "" ? valor : "Não informado";
}

export default async function ClientePage({ params }: Props) {
  const { id } = await params;

  const cliente = await prisma.cliente.findUnique({
    where: {
      id,
    },
  });

  if (!cliente) {
    notFound();
  }

  return (
    <main className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/clientes"
            className="text-sm text-blue-600 hover:underline"
          >
            ← Voltar
          </Link>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            {cliente.nome}
          </h1>

          <p className="mt-1 text-slate-500">
            Código: {cliente.codigo}
          </p>
        </div>

        <Link
          href={`/clientes/${cliente.id}/editar`}
          className="rounded-lg bg-blue-700 px-4 py-2 text-white hover:bg-blue-800"
        >
          Editar
        </Link>
      </div>

      <section className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-lg font-semibold">
          Dados do Cliente
        </h2>

        <div className="grid gap-5 md:grid-cols-2">

          <div>
            <p className="text-sm text-slate-500">Tipo</p>
            <p className="font-medium">
              {cliente.tipoPessoa === "FISICA"
                ? "Pessoa Física"
                : "Pessoa Jurídica"}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">CPF/CNPJ</p>
            <p className="font-medium">{campo(cliente.cpfCnpj)}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">RG</p>
            <p className="font-medium">{campo(cliente.rg)}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">E-mail</p>
            <p className="font-medium">{campo(cliente.email)}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Telefone</p>
            <p className="font-medium">{campo(cliente.telefone)}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Celular</p>
            <p className="font-medium">{campo(cliente.celular)}</p>
          </div>

        </div>
      </section>

      <section className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-lg font-semibold">
          Endereço
        </h2>

        <div className="grid gap-5 md:grid-cols-2">

          <div>
            <p className="text-sm text-slate-500">CEP</p>
            <p className="font-medium">{campo(cliente.cep)}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Logradouro</p>
            <p className="font-medium">{campo(cliente.logradouro)}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Número</p>
            <p className="font-medium">{campo(cliente.numero)}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Complemento</p>
            <p className="font-medium">{campo(cliente.complemento)}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Bairro</p>
            <p className="font-medium">{campo(cliente.bairro)}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Cidade</p>
            <p className="font-medium">{campo(cliente.cidade)}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Estado</p>
            <p className="font-medium">{campo(cliente.estado)}</p>
          </div>

        </div>
      </section>

      <section className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-lg font-semibold">
          Observações
        </h2>

        <p className="text-slate-700 whitespace-pre-wrap">
          {campo(cliente.observacoes)}
        </p>
      </section>
    </main>
  );
}