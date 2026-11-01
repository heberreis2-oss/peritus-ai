"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState } from "react";
import { redefinirSenha, type RedefinirState } from "./actions";

const inicial: RedefinirState = { success: false, message: "" };

function FormularioRedefinirSenha() {
  const token = useSearchParams().get("token") ?? "";
  const [estado, acao, pendente] = useActionState(redefinirSenha, inicial);
  return <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-blue-600">PERITUS</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-950">Criar nova senha</h1>
      <form action={acao} className="mt-8 space-y-5">
        <input type="hidden" name="token" value={token} />
        {estado.message ? <p aria-live="polite" className={`rounded-lg border px-4 py-3 text-sm ${estado.success ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>{estado.message}</p> : null}
        {!estado.success ? <>
          <div><label htmlFor="senha" className="mb-2 block text-sm font-semibold text-slate-800">Nova senha</label><input id="senha" name="senha" type="password" autoComplete="new-password" minLength={8} required className="w-full rounded-lg border border-slate-300 px-4 py-3" /></div>
          <div><label htmlFor="confirmacao" className="mb-2 block text-sm font-semibold text-slate-800">Confirmar senha</label><input id="confirmacao" name="confirmacao" type="password" autoComplete="new-password" minLength={8} required className="w-full rounded-lg border border-slate-300 px-4 py-3" /></div>
          <button disabled={pendente || !token} className="w-full rounded-lg bg-blue-600 px-4 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-60">{pendente ? "Alterando..." : "Alterar senha"}</button>
        </> : null}
        <Link href="/login" className="block text-center text-sm font-semibold text-blue-700 hover:underline">Ir para o login</Link>
      </form>
    </div>
  </main>;
}

export default function RedefinirSenhaPage() {
  return <Suspense fallback={<main className="min-h-screen bg-slate-100" />}><FormularioRedefinirSenha /></Suspense>;
}
