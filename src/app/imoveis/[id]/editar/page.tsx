import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";

import NovoImovelForm from "@/components/imoveis/form/NovoImovelForm";
import type { ImovelFormData } from "@/components/imoveis/form/tipos";

import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";

type EditarImovelPageProps = {
  params: Promise<{
    id: string;
  }>;
};

function converterParaTexto(
  valor: unknown,
): string {
  if (valor === null || valor === undefined) {
    return "";
  }

  return String(valor);
}

export default async function EditarImovelPage({
  params,
}: EditarImovelPageProps) {
  await exigirSessaoPagina();

  const { id } = await params;

  const [imovel, clientes] = await Promise.all([
    prisma.imovel.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        codigo: true,
        clienteId: true,
        titulo: true,
        tipo: true,
        finalidade: true,

        cep: true,
        logradouro: true,
        numero: true,
        complemento: true,
        bairro: true,
        cidade: true,
        estado: true,

        latitude: true,
        longitude: true,

        areaTerreno: true,
        areaConstruida: true,
        areaPrivativa: true,

        quartos: true,
        suites: true,
        banheiros: true,
        vagas: true,
        anoConstrucao: true,

        padraoConstrutivo: true,
        conservacao: true,
        matricula: true,
        cnm: true,
        cartorioRegistro: true,
        titularDocumental: true,
        cadastroMunicipal: true,
        zonaFiscal: true,
        quadra: true,
        lote: true,
        loteamento: true,
        testada: true,
        fundos: true,
        lateralDireita: true,
        lateralEsquerda: true,
        areaConstrucaoPrincipal: true,
        areaConstrucaoComplementar: true,
        areaAverbada: true,
        numeroAverbacao: true,
        dataAverbacao: true,
        conciliacaoDocumental: true,
        gravamesInformados: true,
        descricao: true,
        observacoes: true,
      },
    }),

    prisma.cliente.findMany({
      select: {
        id: true,
        codigo: true,
        nome: true,
      },
      orderBy: {
        nome: "asc",
      },
    }),
  ]);

  if (!imovel) {
    notFound();
  }

  const imovelParaEdicao: ImovelFormData = {
    id: imovel.id,

    clienteId: imovel.clienteId ?? "",
    titulo: imovel.titulo,
    tipo: converterParaTexto(imovel.tipo),
    finalidade: converterParaTexto(
      imovel.finalidade,
    ),

    cep: imovel.cep ?? "",
    logradouro: imovel.logradouro ?? "",
    numero: imovel.numero ?? "",
    complemento: imovel.complemento ?? "",
    bairro: imovel.bairro ?? "",
    cidade: imovel.cidade ?? "",
    estado: imovel.estado ?? "",

    latitude: converterParaTexto(imovel.latitude),
    longitude: converterParaTexto(
      imovel.longitude,
    ),

    areaTerreno: converterParaTexto(
      imovel.areaTerreno,
    ),
    areaConstruida: converterParaTexto(
      imovel.areaConstruida,
    ),
    areaPrivativa: converterParaTexto(
      imovel.areaPrivativa,
    ),

    quartos: converterParaTexto(imovel.quartos),
    suites: converterParaTexto(imovel.suites),
    banheiros: converterParaTexto(
      imovel.banheiros,
    ),
    vagas: converterParaTexto(imovel.vagas),
    anoConstrucao: converterParaTexto(
      imovel.anoConstrucao,
    ),

    padraoConstrutivo: converterParaTexto(
      imovel.padraoConstrutivo,
    ),
    conservacao: converterParaTexto(
      imovel.conservacao,
    ),
    matricula: imovel.matricula ?? "",
    cnm: imovel.cnm ?? "",
    cartorioRegistro: imovel.cartorioRegistro ?? "",
    titularDocumental: imovel.titularDocumental ?? "",
    cadastroMunicipal: imovel.cadastroMunicipal ?? "",
    zonaFiscal: imovel.zonaFiscal ?? "",
    quadra: imovel.quadra ?? "",
    lote: imovel.lote ?? "",
    loteamento: imovel.loteamento ?? "",
    testada: converterParaTexto(imovel.testada),
    fundos: converterParaTexto(imovel.fundos),
    lateralDireita: converterParaTexto(imovel.lateralDireita),
    lateralEsquerda: converterParaTexto(imovel.lateralEsquerda),
    areaConstrucaoPrincipal: converterParaTexto(imovel.areaConstrucaoPrincipal),
    areaConstrucaoComplementar: converterParaTexto(imovel.areaConstrucaoComplementar),
    areaAverbada: converterParaTexto(imovel.areaAverbada),
    numeroAverbacao: imovel.numeroAverbacao ?? "",
    dataAverbacao: imovel.dataAverbacao?.toISOString().slice(0, 10) ?? "",
    conciliacaoDocumental: imovel.conciliacaoDocumental ?? "",
    gravamesInformados: imovel.gravamesInformados ?? "",
    descricao: imovel.descricao ?? "",
    observacoes: imovel.observacoes ?? "",
  };

  return (
    <AppLayout
      title="Editar Imóvel"
      subtitle={`Altere os dados do imóvel ${imovel.codigo}`}
      activeItem="Imóveis"
    >
      <NovoImovelForm
        clientes={clientes}
        initialData={imovelParaEdicao}
        modo="editar"
      />
    </AppLayout>
  );
}
