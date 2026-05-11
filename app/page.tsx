"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";

type TokenData = {
  id: string;
  name: string;
  symbol: string;
  description: string;
  supply: string | number;
  created_at: string;
  trading_live: boolean;
  logo?: string;
  price?: string | number;
  volume?: string | number;
  buys?: number;
  sells?: number;
  creator_bond?: string | number;
  graduated?: boolean;
graduated_at?: string | null;

};
function formatNumber(value: number) {
  if (value >= 1_000_000_000_000) return `${(value / 1_000_000_000_000).toFixed(2)}T`;
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(2)}K`;
  return value.toFixed(2);
}

export default function Home() {
  const { publicKey, connected } = useWallet();
  const [tokens, setTokens] = useState<TokenData[]>([]);
  const [trending, setTrending] = useState<TokenData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [bondedOnly, setBondedOnly] = useState(false);

  const loadData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);

      const tokensRes = await fetch("/api/tokens");
      const tokensData = await tokensRes.json();

      const trendingRes = await fetch("/api/trending");
      const trendingData = await trendingRes.json();

      if (tokensRes.ok) setTokens(tokensData.tokens || []);
      if (trendingRes.ok) setTrending(trendingData.tokens || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    const interval = setInterval(() => {
      loadData(true);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const filteredTokens = tokens.filter((token) => {
  const matchesSearch =
    token.name.toLowerCase().includes(search.toLowerCase()) ||
    token.symbol.toLowerCase().includes(search.toLowerCase());

  const creatorBond = Number(token.creator_bond || 0);
  const matchesBondFilter = bondedOnly ? creatorBond > 0 : true;

  return matchesSearch && matchesBondFilter;
});

  if (loading) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center">
        Loading...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-black text-white px-6 py-10">
      <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-black px-6 py-14 mb-10 shadow-[0_0_60px_rgba(255,173,0,0.08)]">
  <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,173,0,0.18),transparent_35%)]" />
  <div className="absolute inset-0 opacity-[0.08] bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] bg-[size:40px_40px]" />

  <div className="relative z-10 max-w-4xl">
    <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-orange-400/30 bg-orange-400/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.25em] text-orange-400">
      DegenX Launch Terminal
    </div>
    <div className="mb-8">
  <WalletMultiButton className="!rounded-2xl !bg-orange-400 !px-6 !py-3 !font-black !uppercase !tracking-widest !text-black hover:!bg-orange-300" />
</div>

    <h1 className="terminal-glow mb-5 text-4xl font-black uppercase tracking-tight text-white md:text-6xl">
      Launch Tokens.
      <br />
      Trade Instantly.
      <br />
      Build Cults.
    </h1>

    <p className="mb-8 max-w-2xl text-sm leading-7 text-zinc-400 md:text-base">
      A Solana-native launchpad where creators deploy tokens, traders enter
      through bonding curves, and communities form around live markets.
    </p>

    <div className="flex flex-col gap-3 sm:flex-row">
  <a
    href="/launch"
    className="group rounded-2xl bg-[#ffad00] px-7 py-4 text-center text-xs font-black uppercase tracking-[0.25em] text-black shadow-[0_0_35px_rgba(255,173,0,0.18)] transition hover:-translate-y-0.5 hover:bg-orange-300 hover:shadow-[0_0_45px_rgba(255,173,0,0.28)]"
  >
    Launch Token
  </a>

  <a
    href="#markets"
    className="rounded-2xl border border-zinc-700/80 bg-black/50 px-7 py-4 text-center text-xs font-black uppercase tracking-[0.25em] text-white transition hover:-translate-y-0.5 hover:border-orange-500/50 hover:text-orange-300 hover:shadow-[0_0_30px_rgba(255,173,0,0.08)]"
  >
    Explore Markets
  </a>
  <a
  href="/portfolio"
  className="rounded-2xl border border-green-500/30 bg-green-500/10 px-7 py-4 text-center text-xs font-black uppercase tracking-[0.25em] text-green-300 transition hover:-translate-y-0.5 hover:border-green-400/50 hover:bg-green-500/15 hover:text-green-200 hover:shadow-[0_0_30px_rgba(34,197,94,0.10)]"
>
  Portfolio
</a>

</div>
  </div>

  <div className="relative z-10 mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
    <div className="terminal-card rounded-2xl p-4">
      <p className="terminal-label">Tokens</p>
      <p className="mt-2 text-2xl font-black text-white">Live</p>
    </div>

    <div className="terminal-card rounded-2xl p-4">
      <p className="terminal-label">Pricing</p>
      <p className="mt-2 text-2xl font-black text-[#ffad00]">Curve</p>
    </div>

    <div className="terminal-card rounded-2xl p-4">
      <p className="terminal-label">Trading</p>
      <p className="mt-2 text-2xl font-black text-green-400">Active</p>
    </div>

    <div className="terminal-card rounded-2xl p-4">
      <p className="terminal-label">Network</p>
      <p className="mt-2 text-2xl font-black text-white">Solana</p>
    </div>
  </div>
</section>
<section className="hidden">
  <div className="absolute inset-0 opacity-20">
    <div className="grid-noise h-full w-full" />
  </div>

  <div className="relative z-10 flex items-start justify-between gap-10">

    <div className="max-w-3xl">

      <div className="mb-5 inline-flex items-center gap-3 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-2">
        <div className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />

        <span className="text-xs font-bold uppercase tracking-[0.3em] text-orange-300">
          Live Bonding Curve Engine
        </span>
      </div>

      <h1 className="text-6xl font-black uppercase leading-none tracking-tight text-white">
        Launch.
        <br />
        Trade.
        <br />
        Dominate.
      </h1>

      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-zinc-400">
        A next-generation Solana memecoin launchpad powered by a real-time
        bonding curve engine, live trading mechanics, and terminal-grade
        analytics.
      </p>

      <div className="mt-8 flex items-center gap-4">

        <Link
          href="/launch"
          className="rounded-2xl bg-orange-400 px-7 py-4 text-sm font-black uppercase tracking-[0.2em] text-black transition hover:bg-orange-300"
        >
          Launch Token
        </Link>

        <a
          href="#markets"
          className="rounded-2xl border border-zinc-700 px-7 py-4 text-sm font-black uppercase tracking-[0.2em] text-white transition hover:border-orange-400 hover:text-orange-300"
        >
          Explore Markets
        </a>

      </div>

      <div className="mt-10 flex flex-wrap gap-8">

        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">
            Total Tokens
          </p>

          <p className="mt-2 text-3xl font-black text-white">
            {tokens.length}
          </p>
        </div>

        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">
            Trading Status
          </p>

          <p className="mt-2 text-3xl font-black text-green-400">
            LIVE
          </p>
        </div>

        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">
            Bonding Curve
          </p>

          <p className="mt-2 text-3xl font-black text-orange-300">
            ACTIVE
          </p>
        </div>

      </div>

    </div>

    <div className="hidden xl:block w-[420px] rounded-[32px] border border-zinc-800 bg-black/80 p-6">

      <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <p className="text-xs uppercase tracking-[0.3em] text-zinc-500">
          Terminal Feed
        </p>

        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-xs text-green-400">
            LIVE
          </span>
        </div>
      </div>

      <div className="mt-5 space-y-4 font-mono text-sm">

        {filteredTokens.slice(0, 6).map((token) => (
          <div
            key={token.id}
            className="flex items-center justify-between rounded-2xl border border-zinc-900 bg-zinc-950 px-4 py-3"
          >
            <div>
              <p className="font-bold uppercase text-white">
                {token.symbol}
              </p>

              <p className="text-xs text-zinc-500">
                {token.name}
              </p>
            </div>

            <div className="text-right">
              <p className="font-bold text-green-400">
                {Number(token.price || 0).toFixed(6)}
              </p>

              <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                SOL
              </p>
            </div>
          </div>
        ))}

      </div>

    </div>

  </div>

</section>
<section className="mt-10 rounded-[40px] border border-zinc-800/80 bg-black/80 p-6 shadow-[0_0_55px_rgba(255,173,0,0.06)] md:p-8">
  <div className="mb-8 flex flex-col gap-5 border-b border-zinc-800/80 pb-6 md:flex-row md:items-end md:justify-between">
    <div>
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-2">
        <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
        <span className="text-[10px] font-black uppercase tracking-[0.35em] text-orange-300">
          Launchpad Differentiation
        </span>
      </div>

      <h2 className="terminal-glow text-4xl font-black uppercase tracking-tight text-white md:text-5xl">
        Why This Platform Wins
      </h2>

      <p className="mt-4 max-w-3xl text-sm leading-7 text-zinc-400 md:text-base">
        Not just token creation. This launchpad adds creator conviction, market discovery,
        holder-only community access, and growth coordination directly into the trading flow.
      </p>
    </div>

    <div className="rounded-3xl border border-orange-500/20 bg-orange-500/10 px-6 py-5">
      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-orange-300">
        Positioning
      </p>
      <p className="mt-2 text-2xl font-black uppercase text-white">
        Trust + Growth Layer
      </p>
    </div>
  </div>

  <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
    <div className="rounded-3xl border border-zinc-800/80 bg-zinc-950/70 p-6 transition hover:-translate-y-1 hover:border-orange-500/40 hover:shadow-[0_0_35px_rgba(255,173,0,0.08)]">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-orange-500/30 bg-orange-500/10 text-xl">
        ◈
      </div>

      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-orange-300">
        Creator Bond
      </p>

      <h3 className="mt-3 text-xl font-black uppercase text-white">
        Skin In The Game
      </h3>

      <p className="mt-3 text-sm leading-6 text-zinc-400">
        Creators can publicly commit a bond, giving traders a visible conviction signal before they buy.
      </p>
    </div>

    <div className="rounded-3xl border border-zinc-800/80 bg-zinc-950/70 p-6 transition hover:-translate-y-1 hover:border-green-500/40 hover:shadow-[0_0_35px_rgba(34,197,94,0.08)]">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-green-500/30 bg-green-500/10 text-xl">
        ◎
      </div>

      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-green-300">
        Reputation
      </p>

      <h3 className="mt-3 text-xl font-black uppercase text-white">
        Creator Score
      </h3>

      <p className="mt-3 text-sm leading-6 text-zinc-400">
        Token pages calculate a launch credibility score from bond size, live status, volume, and activity.
      </p>
    </div>

    <div className="rounded-3xl border border-zinc-800/80 bg-zinc-950/70 p-6 transition hover:-translate-y-1 hover:border-yellow-500/40 hover:shadow-[0_0_35px_rgba(234,179,8,0.08)]">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-yellow-500/30 bg-yellow-500/10 text-xl">
        🔒
      </div>

      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-yellow-300">
        War Room
      </p>

      <h3 className="mt-3 text-xl font-black uppercase text-white">
        Holder-Gated Alpha
      </h3>

      <p className="mt-3 text-sm leading-6 text-zinc-400">
        Buyers unlock private token rooms after holding enough tokens, creating a reason to stay engaged.
      </p>
    </div>

    <div className="rounded-3xl border border-zinc-800/80 bg-zinc-950/70 p-6 transition hover:-translate-y-1 hover:border-blue-500/40 hover:shadow-[0_0_35px_rgba(59,130,246,0.08)]">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-500/30 bg-blue-500/10 text-xl">
        ⚡
      </div>

      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-300">
        Missions
      </p>

      <h3 className="mt-3 text-xl font-black uppercase text-white">
        Community Growth
      </h3>

      <p className="mt-3 text-sm leading-6 text-zinc-400">
        Holder missions turn each token page into a coordination hub for raids, memes, and launch growth.
      </p>
    </div>
  </div>
</section>
        

         
        <div
  id="markets"
  className="grid grid-cols-[minmax(0,1fr)_360px] gap-8 items-start"
>
          <section className="min-w-0">
  <div className="mb-8 rounded-3xl border border-zinc-800/80 bg-black/70 p-6 shadow-[0_0_40px_rgba(255,173,0,0.05)]">
    <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
      <div>
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-2">
          <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-[10px] font-black uppercase tracking-[0.35em] text-orange-300">
            Live Market Terminal
          </span>
        </div>

        <h2 className="terminal-glow text-4xl font-black uppercase tracking-tight text-white">
          All Tokens
        </h2>

        <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
          Discover live launches, bonding curve activity, and early market momentum across the terminal.
        </p>
      </div>

      <div className="w-full xl:w-[360px]">
        <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.25em] text-zinc-500">
          Search Market
        </label>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search token name or symbol..."
          className="w-full rounded-2xl border border-zinc-800/80 bg-zinc-950 px-5 py-4 text-sm text-white outline-none transition focus:border-orange-500/50 focus:shadow-[0_0_25px_rgba(255,173,0,0.12)]"
        />
        <button
  type="button"
  onClick={() => setBondedOnly((value) => !value)}
  className={`rounded-2xl border px-5 py-3 text-xs font-black uppercase tracking-[0.25em] transition ${
    bondedOnly
      ? "border-green-500/40 bg-green-500/10 text-green-300 shadow-[0_0_25px_rgba(34,197,94,0.10)]"
      : "border-zinc-800/80 bg-zinc-950 text-zinc-500 hover:border-green-500/30 hover:text-green-300"
  }`}
>
  {bondedOnly ? "Bonded Only" : "All Markets"}
</button>
      </div>
    </div>
  </div>

            {filteredTokens.length === 0 ? (
  <div className="rounded-3xl border border-zinc-800/80 bg-black/80 p-10 text-center shadow-[0_0_40px_rgba(255,173,0,0.05)]">
    <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-orange-500/30 bg-orange-500/10 text-2xl">
      ⌕
    </div>

    <p className="text-[10px] font-black uppercase tracking-[0.35em] text-orange-300">
      No Market Match
    </p>

    <h3 className="mt-3 text-2xl font-black uppercase tracking-tight text-white">
      No Tokens Found
    </h3>

    <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-zinc-400">
  {bondedOnly
    ? "No bonded launches match your current search. Clear the filter or try another token."
    : "No live launch matches your current search. Try another token name or symbol."}
</p>
  </div>
) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                {filteredTokens.map((token) => {
                  const price = Number(token.price || 0.0001);
                  const volume = Number(token.volume || 0);
                  const creatorBond = Number(token.creator_bond || 0);

                  return (
                    <Link key={token.id} href={`/token/${token.id}`} prefetch={true}>
  <div className="group relative overflow-hidden rounded-3xl border border-zinc-800/80 bg-black/80 p-6 shadow-[0_0_30px_rgba(255,173,0,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-orange-500/40 hover:shadow-[0_0_45px_rgba(255,173,0,0.12)]">

    <div className="absolute inset-0 opacity-0 transition group-hover:opacity-100 bg-gradient-to-br from-orange-500/5 via-transparent to-transparent" />

    <div className="relative z-10">

      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
  {(token as any).logo_url ? (
  <img
    src={(token as any).logo_url}
    alt={token.name}
    className="h-14 w-14 rounded-2xl border border-zinc-800 object-cover"
  />
) : (
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 text-xl font-black text-orange-300">
      {token.symbol?.charAt(0)}
    </div>
  )}

  <div>
    <p className="text-xs uppercase tracking-[0.25em] text-zinc-500">
      {token.symbol}
    </p>

    <h2 className="mt-2 text-2xl font-black uppercase tracking-tight text-white">
      {token.name}
    </h2>
  </div>
</div>

        <div className="rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-orange-300">
          LIVE
        </div>
        {creatorBond > 0 && (
  <div className="mt-2 inline-flex rounded-full border border-green-500/30 bg-green-500/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-green-300">
    Bonded {creatorBond.toFixed(2)} SOL
  </div>
)}

{token.graduated && (
  <div className="mt-2 inline-flex rounded-full border border-green-500/30 bg-green-500/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-green-300">
    Graduated
  </div>
)}

      </div>

      <div className="mt-6 grid grid-cols-2 gap-4">

        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-4 shadow-inner shadow-black">
          <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">
            Price
          </p>

          <p className="mt-2 text-lg font-bold text-green-400">
            {price.toFixed(6)} SOL
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-4 shadow-inner shadow-black">
          <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">
            Volume
          </p>

          <p className="mt-2 text-lg font-bold text-white">
            {formatNumber(volume)}
          </p>
        </div>

      </div>

      <div className="mt-5 flex items-center justify-between border-t border-zinc-800 pt-4">

        <div>
          <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">
            Market Cap
          </p>

          <p className="mt-1 font-bold text-orange-300">
            {formatNumber(price * 1000000)} SOL
          </p>
        </div>

        <div className="text-right">
          <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">
            Status
          </p>

          <p className="mt-1 font-bold text-green-400">
            Bonding Curve Active
          </p>
        </div>

      </div>

    </div>
  </div>
</Link>
                  );
                })}
              </div>
            )}
          </section>
          <aside className="sticky top-6 space-y-6">
  <div className="rounded-3xl border border-zinc-800/80 bg-black/80 p-5 shadow-[0_0_40px_rgba(255,173,0,0.05)]">
    <div className="mb-5 flex items-center justify-between border-b border-zinc-800/80 pb-4">
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.35em] text-orange-300">
          Terminal Feed
        </p>
        <h3 className="mt-2 text-xl font-black uppercase tracking-tight text-white">
          Trending
        </h3>
      </div>

      <div className="flex items-center gap-2 rounded-full border border-green-500/20 bg-green-500/10 px-3 py-1">
        <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-green-400">
          Live
        </span>
      </div>
    </div>

    <div className="space-y-3">
      {filteredTokens.slice(0, 5).map((token, index) => {
        const price = Number(token.price || 0);

        return (
          <Link key={token.id} href={`/token/${token.id}`} prefetch={true}>
            <div className="group flex items-center justify-between rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-4 transition-all duration-300 hover:border-orange-500/40 hover:bg-orange-500/5 hover:shadow-[0_0_25px_rgba(255,173,0,0.08)]">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-orange-500/30 bg-orange-500/10 text-xs font-black text-orange-300">
                  #{index + 1}
                </div>

                <div>
                  <p className="max-w-[130px] truncate text-sm font-black uppercase text-white">
                    {token.symbol}
                  </p>

                  <p className="max-w-[130px] truncate text-xs text-zinc-500">
                    {token.name}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-sm font-black text-green-400">
                  {price.toFixed(6)}
                </p>

                <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                  SOL
                </p>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  </div>

  <div className="rounded-3xl border border-zinc-800/80 bg-black/80 p-5 shadow-[0_0_40px_rgba(255,173,0,0.04)]">
    <div className="mb-5">
      <p className="text-[10px] font-black uppercase tracking-[0.35em] text-orange-300">
        Market Pulse
      </p>
      <h3 className="mt-2 text-xl font-black uppercase tracking-tight text-white">
        Network Status
      </h3>
    </div>

    <div className="grid gap-3">
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-4">
        <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">
          Total Tokens
        </p>
        <p className="mt-2 text-2xl font-black text-white">
          {tokens.length}
        </p>
      </div>

      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-4">
        <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">
          Live Trading
        </p>
        <p className="mt-2 text-2xl font-black text-green-400">
          Active
        </p>
      </div>

      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-4">
        <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">
          Bonding Curve
        </p>
        <p className="mt-2 text-xl font-black text-orange-300">
          Enabled
        </p>
      </div>
    </div>
  </div>
</aside>

          
        </div>
      
    </main>
  );
}