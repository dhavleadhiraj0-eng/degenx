"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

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
};

export default function TrendingPage() {
  const [tokens, setTokens] = useState<TokenData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTrending = async () => {
      try {
        const res = await fetch("/api/trending");
        const data = await res.json();

        if (res.ok) {
          setTokens(data.tokens || []);
        }
      } catch (error) {
        console.error("Trending error:", error);
      } finally {
        setLoading(false);
      }
    };

    loadTrending();
  }, []);

  if (loading) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center">
        <p>Loading trending tokens...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-black text-white px-4 py-10">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between gap-4 mb-8 flex-wrap">
          <div>
            <h1 className="text-4xl font-bold">Trending Tokens</h1>
            <p className="text-gray-400 mt-2">
              Ranked by volume and buys
            </p>
          </div>

          <Link
            href="/"
            className="bg-white text-black px-6 py-3 rounded-lg font-semibold hover:bg-gray-200 transition"
          >
            Back Home
          </Link>
        </div>

        {tokens.length === 0 ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 text-gray-400">
            No trending tokens yet.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tokens.map((token, index) => {
              const price = Number(token.price || 0.0001);
              const volume = Number(token.volume || 0);
              const buys = Number(token.buys || 0);
              const sells = Number(token.sells || 0);

              return (
                <Link
                  key={token.id}
                  href={`/token/${token.id}`}
                  className="block bg-zinc-900 border border-zinc-800 rounded-2xl p-6 hover:border-green-500 transition"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm text-green-400 font-semibold">
                      #{index + 1}
                    </span>

                    <span
                      className={
                        token.trading_live
                          ? "text-xs text-green-400"
                          : "text-xs text-yellow-400"
                      }
                    >
                      {token.trading_live ? "Live" : "Not Live"}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 mb-4">
                    {(token as any).logo_url ? (
  <img
    src={(token as any).logo_url}
    alt={token.name}
    className="w-14 h-14 rounded-full object-cover border border-zinc-700"
  />
) : (
                      <div className="w-14 h-14 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-lg font-bold">
                        {token.symbol?.charAt(0)}
                      </div>
                    )}

                    <div>
                      <h2 className="text-xl font-semibold">{token.name}</h2>
                      <p className="text-sm text-gray-400">${token.symbol}</p>
                    </div>
                  </div>

                  <p className="text-sm text-gray-400 mb-4 line-clamp-2">
                    {token.description || "No description provided."}
                  </p>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="bg-zinc-800 rounded-xl p-3">
                      <p className="text-gray-400">Price</p>
                      <p className="font-semibold">{price.toFixed(6)} SOL</p>
                    </div>

                    <div className="bg-zinc-800 rounded-xl p-3">
                      <p className="text-gray-400">Volume</p>
                      <p className="font-semibold">{volume.toFixed(2)} SOL</p>
                    </div>

                    <div className="bg-zinc-800 rounded-xl p-3">
                      <p className="text-gray-400">Buys</p>
                      <p className="font-semibold">{buys}</p>
                    </div>

                    <div className="bg-zinc-800 rounded-xl p-3">
                      <p className="text-gray-400">Sells</p>
                      <p className="font-semibold">{sells}</p>
                    </div>
                  </div>

                  <p className="text-xs text-gray-500 mt-4">
                    Created: {new Date(token.created_at).toLocaleString()}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}