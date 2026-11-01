"use client";

import Link from "next/link";
import { useActionState } from "react";
import { solicitarRecuperacao, type RecuperacaoState } from "./actions";

const inicial: RecuperacaoState = { success: false, message: "" };

export default function EsqueciSenhaPage() {
  const [estado, acao, pendente] = useActionState(solicitarRecuperacao, inicial);
  return <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-blue-600">PERITUS</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-950">Recuperar senha</h1>
      <p className="mt-2 text-sm text-slate-600">Enviaremos um link válido por 30 minutos.</p>
      <form action={acao} className="mt-8 space-y-5">
        {estado.message ? <p aria-live="polite" className={`rounded-lg border px-4 py-3 text-sm ${estado.success ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>{estado.message}</p> : null}
        <div><label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-800">E-mail</label><input id="email" name="email" type="email" autoComplete="email" required className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></div>
        <button disabled={pendente} className="w-full rounded-lg bg-blue-600 px-4 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">{pendente ? "Enviando..." : "Enviar link"}</button>
        <Link href="/login" className="block text-center text-sm font-semibold text-blue-700 hover:underline">Voltar ao login</Link>
      </form>
    </div>
  </main>;
}
