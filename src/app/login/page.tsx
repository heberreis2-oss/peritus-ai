"use client";

import { useActionState } from "react";
import Link from "next/link";

import {
  entrar,
  type LoginState,
} from "./actions";

const initialState: LoginState = {
  success: false,
  message: "",
  errors: {},
  values: {
    email: "",
  },
};

export default function LoginPage() {
  const [state, action, pending] =
    useActionState(
      entrar,
      initialState,
    );

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-blue-600">
            PERITUS
          </p>

          <h1 className="mt-2 text-3xl font-bold text-slate-950">
            Acessar sistema
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            Informe seu e-mail e senha.
          </p>
        </div>

        <form
          action={action}
          className="space-y-5"
        >
          {state.errors?.form ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {state.errors.form}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-semibold text-slate-800"
            >
              E-mail
            </label>

            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={
                state.values?.email ?? ""
              }
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              placeholder="seuemail@exemplo.com"
            />

            {state.errors?.email ? (
              <p className="mt-2 text-sm text-red-600">
                {state.errors.email}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="senha"
              className="mb-2 block text-sm font-semibold text-slate-800"
            >
              Senha
            </label>

            <input
              id="senha"
              name="senha"
              type="password"
              autoComplete="current-password"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              placeholder="Sua senha"
            />

            {state.errors?.senha ? (
              <p className="mt-2 text-sm text-red-600">
                {state.errors.senha}
              </p>
            ) : null}
          </div>

          <div className="text-right">
            <Link href="/esqueci-senha" className="text-sm font-semibold text-blue-700 hover:underline">
              Esqueci minha senha
            </Link>
          </div>

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending
              ? "Entrando..."
              : "Entrar"}
          </button>
        </form>
      </div>
    </main>
  );
}
