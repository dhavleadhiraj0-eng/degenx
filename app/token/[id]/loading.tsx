export default function TokenLoading() {
  return (
    <main className="min-h-screen bg-black px-4 py-10 text-white md:px-8">
      <div className="mx-auto max-w-6xl animate-pulse">
        <div className="mb-8 h-8 w-48 rounded-lg bg-zinc-900" />

        <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-8">
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 rounded-2xl bg-zinc-900" />
            <div>
              <div className="mb-3 h-8 w-56 rounded-lg bg-zinc-900" />
              <div className="h-4 w-32 rounded-lg bg-zinc-900" />
            </div>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            <div className="h-28 rounded-2xl bg-zinc-900" />
            <div className="h-28 rounded-2xl bg-zinc-900" />
            <div className="h-28 rounded-2xl bg-zinc-900" />
          </div>

          <div className="mt-8 h-64 rounded-3xl bg-zinc-900" />
        </div>
      </div>
    </main>
  );
}