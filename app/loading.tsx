export default function HomeLoading() {
  return (
    <main className="min-h-screen bg-black px-6 py-10 text-white">
      <div className="mx-auto max-w-6xl animate-pulse">
        <div className="mb-10 rounded-3xl border border-zinc-800 bg-zinc-950 p-8">
          <div className="mb-4 h-5 w-52 rounded bg-zinc-900" />
          <div className="mb-4 h-12 w-96 max-w-full rounded bg-zinc-900" />
          <div className="h-5 w-[520px] max-w-full rounded bg-zinc-900" />

          <div className="mt-8 flex gap-3">
            <div className="h-11 w-36 rounded-xl bg-zinc-900" />
            <div className="h-11 w-36 rounded-xl bg-zinc-900" />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="h-60 rounded-3xl border border-zinc-800 bg-zinc-950" />
          <div className="h-60 rounded-3xl border border-zinc-800 bg-zinc-950" />
          <div className="h-60 rounded-3xl border border-zinc-800 bg-zinc-950" />
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="h-44 rounded-3xl border border-zinc-800 bg-zinc-950" />
          <div className="h-44 rounded-3xl border border-zinc-800 bg-zinc-950" />
        </div>
      </div>
    </main>
  );
}