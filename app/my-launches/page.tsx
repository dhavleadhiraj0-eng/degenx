"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useWallet } from "@solana/wallet-adapter-react";

type TokenData = {
  id: string;
  name: string;
  symbol: string;
  description: string;
  supply: string | number;
  creatorWallet?: string;
  creator_wallet?: string;
  createdAt?: string;
  created_at?: string;
  tradingLive?: boolean;
  trading_live?: boolean;
};

export default function MyLaunchesPage() {
  const { publicKey, connected } = useWallet();
  const [mounted, setMounted] = useState(false);
  const [tokens, setTokens] = useState<TokenData[]>([]);

  useEffect(() => {
  setMounted(true);

  if (!connected || !publicKey) {
    setTokens([]);
    return;
  }

  const loadMyLaunches = async () => {
    try {
      const response = await fetch(`/api/portfolio/${publicKey.toBase58()}`);
      const data = await response.json();

      setTokens(data.createdTokens || data.tokens || []);
    } catch (error) {
      console.error("LOAD MY LAUNCHES ERROR:", error);
      setTokens([]);
    }
  };

  loadMyLaunches();
}, [connected, publicKey]);

  if (!mounted) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center">
        <p>Loading...</p>
      </main>
    );
  }

  if (!connected || !publicKey) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center px-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center max-w-lg w-full">
          <h1 className="text-3xl font-bold mb-4">My Launches</h1>
          <p className="text-gray-400 mb-6">Connect your wallet to view your launched tokens.</p>
          <Link
            href="/"
            className="inline-block bg-white text-black px-6 py-3 rounded-lg font-semibold"
          >
            Go Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-black text-white px-4 py-10">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-4 mb-8 flex-wrap">
          <div>
            <h1 className="text-4xl font-bold">My Launches</h1>
            <p className="text-gray-400 mt-2 break-all">
              Wallet: {publicKey.toBase58()}
            </p>
          </div>

          <Link
            href="/launch"
            className="bg-white text-black px-6 py-3 rounded-lg font-semibold hover:bg-gray-200 transition"
          >
            Launch New Token
          </Link>
        </div>

        {tokens.length === 0 ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 text-gray-400">
            You have not launched any tokens yet.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {tokens.map((token) => (
              <Link
                key={token.id}
                href={`/token/${token.id}`}
                className="block bg-zinc-900 border border-zinc-800 rounded-2xl p-6 hover:border-zinc-600 transition"
              >
                <div className="flex items-center justify-between mb-3">
  <div className="flex items-center gap-3">
    {(token as any).logo_url ? (
      <img
        src={(token as any).logo_url}
        alt={token.name}
        className="h-14 w-14 rounded-2xl border border-zinc-700 object-cover"
      />
    ) : (
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-800 text-xl font-bold">
        {token.symbol?.charAt(0)}
      </div>
    )}

    <div>
      <h2 className="text-2xl font-semibold">{token.name}</h2>
      <span className="text-sm text-gray-400">${token.symbol}</span>
    </div>
  </div>
</div>

                <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                  {token.description || "No description provided."}
                </p>

                <div className="space-y-2 text-sm">
                  <p>
                    <span className="text-gray-400">Supply:</span> {token.supply}
                  </p>
                  <p>
                    <span className="text-gray-400">Trading:</span>{" "}
                    <span className="text-yellow-400">
                      {token.tradingLive || token.trading_live ? "Live" : "Not live yet"}
                    </span>
                  </p>
                  <p className="text-gray-500">
                    {new Date(token.createdAt || token.created_at || "").toLocaleString()}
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