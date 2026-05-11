"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useWallet } from "@solana/wallet-adapter-react";

type Holding = {
  id: string;
  wallet: string;
  balance: number;
  token_id: string;
  tokens: {
    id: string;
    name: string;
    symbol: string;
    description: string;
    supply: number;
    creator_wallet: string;
    created_at: string;
    trading_live: boolean;
    logo?: string;
  };
};

export default function PortfolioPage() {
  const { publicKey, connected } = useWallet();
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPortfolio = async () => {
      if (!publicKey) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`/api/portfolio/${publicKey.toBase58()}`);
        const data = await res.json();

        if (res.ok) {
          setHoldings(data.holdings || []);
        }
      } catch (err) {
        console.error("Portfolio error:", err);
      } finally {
        setLoading(false);
      }
    };

    loadPortfolio();
  }, [publicKey]);

  if (!connected || !publicKey) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center px-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center max-w-lg w-full">
          <h1 className="text-3xl font-bold mb-4">Portfolio</h1>
          <p className="text-gray-400 mb-6">Connect your wallet to see your holdings.</p>
          <Link href="/" className="inline-block bg-white text-black px-6 py-3 rounded-lg font-semibold">
            Go Home
          </Link>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center">
        <p>Loading portfolio...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-black px-4 py-10 text-white md:px-8">
      <div className="mx-auto max-w-6xl">
  <div className="mb-8 rounded-3xl border border-zinc-800/80 bg-black/80 p-6 shadow-[0_0_45px_rgba(255,173,0,0.06)]">
    <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
      <div>
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-2">
          <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-[10px] font-black uppercase tracking-[0.35em] text-orange-300">
            Wallet Terminal
          </span>
        </div>

        <h1 className="terminal-glow text-4xl font-black uppercase tracking-tight text-white">
          Portfolio
        </h1>

        <p className="mt-3 max-w-3xl break-all text-sm leading-6 text-zinc-400">
          Wallet: {publicKey.toBase58()}
        </p>
      </div>

      <Link
        href="/"
        className="inline-flex items-center justify-center rounded-2xl border border-zinc-700/80 bg-black/50 px-6 py-4 text-xs font-black uppercase tracking-[0.25em] text-white transition hover:-translate-y-0.5 hover:border-orange-500/50 hover:text-orange-300 hover:shadow-[0_0_30px_rgba(255,173,0,0.08)]"
      >
        Back Home
      </Link>
    </div>
  </div>

        {holdings.length === 0 ? (
  <div className="rounded-3xl border border-zinc-800/80 bg-black/80 p-10 text-center shadow-[0_0_40px_rgba(255,173,0,0.05)]">
    <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-orange-500/30 bg-orange-500/10 text-2xl">
      ◇
    </div>

    <p className="text-[10px] font-black uppercase tracking-[0.35em] text-orange-300">
      No Holdings
    </p>

    <h2 className="mt-3 text-2xl font-black uppercase tracking-tight text-white">
      Your Portfolio Is Empty
    </h2>

    <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-zinc-400">
      Buy tokens from the market terminal and your positions will appear here.
    </p>

    <Link
      href="/#markets"
      className="mt-6 inline-flex rounded-2xl bg-[#ffad00] px-7 py-4 text-xs font-black uppercase tracking-[0.25em] text-black shadow-[0_0_35px_rgba(255,173,0,0.18)] transition hover:bg-orange-300"
    >
      Explore Markets
    </Link>
  </div>
) : (
          <div className="grid md:grid-cols-2 gap-6">
            {holdings.map((holding) => (
              <Link
                key={holding.id}
                href={`/token/${holding.tokens.id}`}
                className="block bg-zinc-900 border border-zinc-800 rounded-2xl p-6 hover:border-zinc-600 transition"
              >
                <div className="flex items-center gap-4 mb-4">
                  {(holding.tokens as any).logo_url ? (
  <img
    src={(holding.tokens as any).logo_url}
    alt={holding.tokens.name}
    className="w-14 h-14 rounded-full object-cover border border-zinc-700"
  />
) : (
                    <div className="w-14 h-14 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-lg font-bold">
                      {holding.tokens.symbol?.charAt(0)}
                    </div>
                  )}

                  <div>
                    <h2 className="text-2xl font-semibold">{holding.tokens.name}</h2>
                    <p className="text-sm text-gray-400">${holding.tokens.symbol}</p>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <p>
                    <span className="text-gray-400">Balance:</span>{" "}
                    {holding.balance}
                  </p>
                  <p>
                    <span className="text-gray-400">Trading:</span>{" "}
                    <span className={holding.tokens.trading_live ? "text-green-400" : "text-yellow-400"}>
                      {holding.tokens.trading_live ? "Live" : "Not live yet"}
                    </span>
                  </p>
                  <p className="text-gray-500">
                    Created: {new Date(holding.tokens.created_at).toLocaleString()}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}