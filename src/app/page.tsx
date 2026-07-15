export default function Home() {
  const cards = [
    { icon: "🏠", title: "Nova Avaliação" },
    { icon: "👥", title: "Clientes" },
    { icon: "🏢", title: "Imóveis" },
    { icon: "📑", title: "Laudos" },
  ];

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="bg-slate-900 text-white shadow">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-8 py-5">
          <div>
            <h1 className="text-3xl font-bold">PERITUS AI</h1>
            <p className="text-slate-300">
              Plataforma Inteligente para Avaliação e Perícia Imobiliária
            </p>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-8 py-12">
        <h2 className="mb-8 text-2xl font-bold text-slate-800">
          Bem-vindo
        </h2>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <div
              key={card.title}
              className="rounded-2xl bg-white p-8 shadow transition hover:shadow-xl"
            >
              <div className="text-5xl">{card.icon}</div>

              <h3 className="mt-6 text-xl font-bold">
                {card.title}
              </h3>

              <p className="mt-2 text-slate-500">
                Acessar módulo
              </p>
            </div>
          ))}
        </div>

        <button className="mt-10 rounded-xl bg-blue-700 px-8 py-4 text-lg font-semibold text-white transition hover:bg-blue-800">
          Iniciar Nova Avaliação
        </button>
      </section>
    </main>
  );
}