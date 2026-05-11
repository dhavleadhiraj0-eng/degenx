"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";

type PredictionBattleCardProps = {
  tokenId: string;
  tokenSymbol: string;
};

export default function PredictionBattleCard({
  tokenId,
  tokenSymbol,
}: PredictionBattleCardProps) {
  const { publicKey, connected } = useWallet();

  const [battle, setBattle] = useState<any>(null);
  const [userVote, setUserVote] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);

  async function loadBattle() {
    try {
      const wallet = publicKey?.toBase58();

      const url = wallet
        ? `/api/tokens/${tokenId}/prediction?wallet=${wallet}`
        : `/api/tokens/${tokenId}/prediction`;

      const res = await fetch(url);
      const data = await res.json();

      if (res.ok) {
        setBattle(data.battle);
        setUserVote(data.userVote);
      } else {
        console.warn("Prediction battle error:", data.error);
      }
    } catch (error) {
      console.error("LOAD PREDICTION ERROR:", error);
    } finally {
      setLoading(false);
    }
  }

  async function joinBattle(side: "whales" | "cult") {
    if (!connected || !publicKey) {
      alert("Connect wallet first");
      return;
    }

    try {
      setVoting(true);

      const res = await fetch(`/api/tokens/${tokenId}/prediction/vote`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          wallet: publicKey.toBase58(),
          side,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Vote failed");
        return;
      }

      await loadBattle();
    } catch (error) {
      console.error("VOTE ERROR:", error);
      alert("Vote failed");
    } finally {
      setVoting(false);
    }
  }

  function getTimeLeft() {
    if (!battle?.ends_at) return "24h";

    const end = new Date(battle.ends_at).getTime();
    const now = Date.now();
    const diff = end - now;

    if (diff <= 0) return "Expired";

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff / (1000 * 60)) % 60);

    return `${hours}h ${minutes}m`;
  }

  useEffect(() => {
    loadBattle();
  }, [tokenId, publicKey]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-zinc-400">
        Loading prediction battle...
      </div>
    );
  }

  if (!battle) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-zinc-400">
        Prediction battle unavailable.
      </div>
    );
  }

  const whalesPercent = battle.whales_percent || 50;
  const cultPercent = battle.cult_percent || 50;

  const whalesProgress = Math.min(
    100,
    (Number(battle.whales_current_sol || 0) /
      Number(battle.whales_target_sol || 100)) *
      100
  );

  const cultProgress = Math.min(
    100,
    (Number(battle.cult_current_holders || 0) /
      Number(battle.cult_target_holders || 1000)) *
      100
  );

  return (
    <div className="rounded-2xl border border-purple-500/30 bg-purple-500/10 p-5">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.25em] text-purple-300">
            DegenX Prediction Battle
          </p>

          <h2 className="mt-2 text-2xl font-black text-white">
            Which path will ${tokenSymbol} complete first?
          </h2>

          <p className="mt-2 text-sm text-purple-100/70">
            Engagement-only prediction. No real-money betting, no tradable shares,
            and no withdrawals.
          </p>
        </div>

        <span className="rounded-xl border border-purple-400/30 bg-black px-4 py-2 text-xs font-black uppercase text-purple-300">
          {battle.status}
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* WHALES */}
        <div className="rounded-2xl border border-blue-400/30 bg-black p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-blue-300">🐋 WHALES</h3>

            {userVote?.side === "whales" && (
              <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-bold text-blue-300">
                Your Pick
              </span>
            )}
          </div>

          <p className="mt-3 text-sm text-zinc-400">
            Target: {Number(battle.whales_target_sol || 100).toFixed(0)} SOL volume
          </p>

          <p className="mt-1 text-sm text-zinc-400">
            Current: {Number(battle.whales_current_sol || 0).toFixed(2)} SOL
          </p>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-blue-400"
              style={{ width: `${whalesProgress}%` }}
            />
          </div>

          <button
            onClick={() => joinBattle("whales")}
            disabled={!!userVote || voting || battle.status !== "active"}
            className="mt-4 w-full rounded-xl bg-blue-400 px-4 py-3 text-sm font-black text-black disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
          >
            {userVote ? "Already Joined" : voting ? "Joining..." : "Join WHALES"}
          </button>
        </div>

        {/* CULT */}
        <div className="rounded-2xl border border-green-400/30 bg-black p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-green-300">🧬 CULT</h3>

            {userVote?.side === "cult" && (
              <span className="rounded-full bg-green-500/20 px-3 py-1 text-xs font-bold text-green-300">
                Your Pick
              </span>
            )}
          </div>

          <p className="mt-3 text-sm text-zinc-400">
            Target: {Number(battle.cult_target_holders || 1000).toLocaleString()} holders
          </p>

          <p className="mt-1 text-sm text-zinc-400">
            Current: {Number(battle.cult_current_holders || 0).toLocaleString()} holders
          </p>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-green-400"
              style={{ width: `${cultProgress}%` }}
            />
          </div>

          <button
            onClick={() => joinBattle("cult")}
            disabled={!!userVote || voting || battle.status !== "active"}
            className="mt-4 w-full rounded-xl bg-green-400 px-4 py-3 text-sm font-black text-black disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
          >
            {userVote ? "Already Joined" : voting ? "Joining..." : "Join CULT"}
          </button>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-zinc-800 bg-black p-4">
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="font-bold text-zinc-300">Battle Pool</span>
          <span className="font-bold text-zinc-500">
            Time Left: {getTimeLeft()}
          </span>
        </div>

        <div className="flex h-4 overflow-hidden rounded-full bg-zinc-800">
          <div className="bg-blue-400" style={{ width: `${whalesPercent}%` }} />
          <div className="bg-green-400" style={{ width: `${cultPercent}%` }} />
        </div>

        <div className="mt-3 flex justify-between text-sm font-bold">
          <span className="text-blue-300">WHALES: {whalesPercent}%</span>
          <span className="text-green-300">CULT: {cultPercent}%</span>
        </div>

        <div className="mt-3 flex justify-between text-xs text-zinc-500">
          <span>{battle.whales_votes || 0} WHALES votes</span>
          <span>{battle.cult_votes || 0} CULT votes</span>
        </div>

        {userVote && (
          <p className="mt-4 rounded-xl border border-purple-500/30 bg-purple-500/10 p-3 text-sm font-bold text-purple-200">
            Your selected path: {userVote.side.toUpperCase()}
          </p>
        )}

        {battle.winning_path && (
          <p className="mt-4 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-3 text-sm font-bold text-yellow-300">
            Winning Path: {battle.winning_path.toUpperCase()}
          </p>
        )}
      </div>
    </div>
  );
}