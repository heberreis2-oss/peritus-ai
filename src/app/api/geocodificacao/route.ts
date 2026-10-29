import { obterUsuarioSessao } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  if (!(await obterUsuarioSessao())) {
    return Response.json({ sucesso: false, mensagem: "Usuário não autenticado." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const { searchParams } = new URL(request.url);

    const logradouro = searchParams.get("logradouro") ?? "";
    const numero = searchParams.get("numero") ?? "";
    const bairro = searchParams.get("bairro") ?? "";
    const cidade = searchParams.get("cidade") ?? "";
    const estado = searchParams.get("estado") ?? "";
    const cep = searchParams.get("cep") ?? "";

    if (!logradouro || !cidade || !estado) {
      return NextResponse.json(
        {
          sucesso: false,
          mensagem: "Endereço incompleto.",
        },
        { status: 400 }
      );
    }

    const endereco = [
      `${logradouro}${numero ? `, ${numero}` : ""}`,
      bairro,
      cidade,
      estado,
      cep,
      "Brasil",
    ]
      .filter(Boolean)
      .join(", ");

    const apiKey = process.env.GEOAPIFY_API_KEY;

    if (!apiKey) {
      console.error("GEOAPIFY_API_KEY não configurada.");

      return NextResponse.json(
        {
          sucesso: false,
          mensagem: "Chave da Geoapify não configurada.",
        },
        { status: 500 }
      );
    }

    const url =
      `https://api.geoapify.com/v1/geocode/search?` +
      `text=${encodeURIComponent(endereco)}` +
      `&filter=countrycode:br` +
      `&limit=1` +
      `&format=json` +
      `&apiKey=${apiKey}`;

    const resposta = await fetch(url, {
      cache: "no-store",
    });

    if (!resposta.ok) {
      console.error(await resposta.text());

      return NextResponse.json(
        {
          sucesso: false,
          mensagem: "Erro ao consultar a Geoapify.",
        },
        { status: 500 }
      );
    }

    const dados = await resposta.json();

    if (!dados.results || dados.results.length === 0) {
      return NextResponse.json({
        sucesso: false,
        mensagem: "Endereço não encontrado.",
      });
    }

    const local = dados.results[0];

    return NextResponse.json({
      sucesso: true,
      latitude: local.lat,
      longitude: local.lon,
      enderecoFormatado: local.formatted,
      confianca: local.rank?.confidence ?? null,
    });
  } catch (erro) {
    console.error(erro);

    return NextResponse.json(
      {
        sucesso: false,
        mensagem: "Erro interno na geocodificação.",
      },
      { status: 500 }
    );
  }
}