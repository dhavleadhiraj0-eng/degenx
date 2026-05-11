"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";

import {
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import TokenTradingViewChart from "@/components/TokenTradingViewChart";


import {
  MINT_SIZE,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  createInitializeMintInstruction,
  createMintToInstruction,
  getAssociatedTokenAddress,
  getMinimumBalanceForRentExemptMint,
} from "@solana/spl-token";

import {
  createCreateMetadataAccountV3Instruction,
  PROGRAM_ID as TOKEN_METADATA_PROGRAM_ID,
} from "@metaplex-foundation/mpl-token-metadata";
import PredictionBattleCard from "@/components/PredictionBattleCard";

type TokenData = {
  id: string;
  name: string;
  symbol: string;
  description: string;
  supply: string | number;
  creator_wallet: string;
  creator_bond?: string | number;
  created_at: string;
  trading_live: boolean;
  website?: string;
  twitter?: string;
  telegram?: string;
  logo?: string;
  price?: string | number;
  volume?: string | number;
  buys?: number;
  sells?: number;
  sol_reserve: number;
token_reserve: number;
exit_fee_bps?: string | number;
platform_fee_earned?: string | number;
creator_fee_earned?: string | number;
graduation_fee_earned?: string | number;
graduated?: boolean;
graduated_at?: string | null;
fair_launch_enabled?: boolean;
max_buy_sol?: string | number;
max_sell_percent?: string | number;
trade_cooldown_seconds?: string | number;
mint_address?: string | null;
launch_tx_signature?: string | null;
chain?: string | null;
onchain_status?: string | null;
};

type ActivityItem = {
  id?: string;
  type: string;
  text: string;
  created_at?: string;
};

type StatsData = {
  price: number;
  marketCap: number;
  volume: number;
  buys: number;
  sells: number;
};

type ChartPoint = {
  price: number;
  supply: number;
};
function formatNumber(value: number) {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(2)}K`;
  return value.toFixed(2);
}

export default function TokenDetailPage() {
  const params = useParams();
  const { connection } = useConnection();
const { publicKey, connected, sendTransaction } = useWallet();
const [retryingMint, setRetryingMint] = useState(false);
const [retryStatus, setRetryStatus] = useState("");
  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  const [token, setToken] = useState<TokenData | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [chartData, setChartData] = useState<ChartPoint[]>([]);

  const [stats, setStats] = useState<StatsData>({
    price: 0.0001,
    marketCap: 0,
    volume: 0,
    buys: 0,
    sells: 0,
  });

  const [priceChange, setPriceChange] = useState(0);
  const [userBalance, setUserBalance] = useState(0);

  const [activeTrade, setActiveTrade] = useState<"buy" | "sell" | null>(null);
  const [buyAmount, setBuyAmount] = useState("");
  const [sellAmount, setSellAmount] = useState("");

  const [loading, setLoading] = useState(true);
  const [loadingTrade, setLoadingTrade] = useState(false);

  useEffect(() => {
    if (!id) return;

    loadToken();

    const interval = setInterval(() => {
      loadToken(true);
    }, 4000);

    return () => clearInterval(interval);
  }, [id, publicKey]);

  const loadToken = async (silent = false) => {
    try {
      if (!silent) setLoading(true);

      const response = await fetch(`/api/tokens/${id}`);
      const result = await response.json();

      if (!response.ok) {
        setToken(null);
        setActivity([]);
        return;
      }

      setToken(result.token);

      const activities: ActivityItem[] = result.activities || [];
      setActivity(activities);

      const price = Number(result.token.price || 0.0001);
      const volume = Number(result.token.volume || 0);
      const buys = Number(result.token.buys || 0);
      const sells = Number(result.token.sells || 0);
      const supply = Number(result.token.supply || 0);

      setStats({
        price,
        marketCap: price * supply,
        volume,
        buys,
        sells,
      });

      const chartResponse = await fetch(`/api/price-history/${id}`);
      const chartResult = await chartResponse.json();

      if (chartResponse.ok) {
        const formattedChart = (chartResult.history || []).map(
  (point: any, index: number) => ({
    price: Number(point.price),
    supply: index + 1,
  })
);

        setChartData(formattedChart);

        if (formattedChart.length >= 2) {
          const last = formattedChart[formattedChart.length - 1].price;
          const prev = formattedChart[formattedChart.length - 2].price;

          if (prev > 0) {
            const change = ((last - prev) / prev) * 100;
            setPriceChange(change);
          }
        } else {
          setPriceChange(0);
        }
      }

      if (publicKey) {
        const portfolioResponse = await fetch(
          `/api/portfolio/${publicKey.toBase58()}`
        );
        const portfolioResult = await portfolioResponse.json();

        if (portfolioResponse.ok) {
          const holding = portfolioResult.holdings.find(
            (h: any) => h.token_id === id
          );

          setUserBalance(holding ? Number(holding.balance) : 0);
        }
      } else {
        setUserBalance(0);
      }
    } catch (error) {
      console.error("loadToken error:", error);
      setToken(null);
      setActivity([]);
    } finally {
      setLoading(false);
    }
  };

  const handleMakeTradingLive = async () => {
    try {
      const response = await fetch(`/api/tokens/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tradingLive: true }),
      });

      const text = await response.text();

let result: any = null;

try {
  result = text ? JSON.parse(text) : null;
} catch (error) {
  console.error("Invalid trading status API response:", text);
  alert("Failed to update trading status. API did not return valid JSON.");
  return;
}

if (!response.ok) {
  alert(result?.error || "Failed to update trading status");
  return;
}

loadToken();
    } catch (error) {
      console.error(error);
      alert("Failed to update trading status");
    }
  };

  const handleBuyToken = async () => {
    if (!publicKey) {
      alert("Connect wallet first");
      return;
    }

    const amount = Number(buyAmount);

    if (!amount || amount <= 0) {
      alert("Enter valid buy amount");
      return;
    }

    try {
      setLoadingTrade(true);

      const response = await fetch(`/api/tokens/${id}/trade`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    type: "buy",
    amount: Number(buyAmount),
    wallet: publicKey.toBase58(),
  }),
});

const data = await response.json();

if (data.success) {
  window.location.reload();
  return;
}

alert(data.error || "buy failed");

      setActiveTrade(null);
      setBuyAmount("");
      await loadToken();
      alert("Buy successful");
    } catch (error) {
      console.error("buy error:", error);
      alert("Buy failed");
    } finally {
      setLoadingTrade(false);
    }
  };

  const handleSellToken = async () => {
    if (!publicKey) {
      alert("Connect wallet first");
      return;
    }
    

    const amount = Number(sellAmount);

    if (!amount || amount <= 0) {
      alert("Enter valid sell amount");
      return;
    }

    if (amount > userBalance) {
      alert("You don’t have enough tokens to sell");
      return;
    }

    try {
      setLoadingTrade(true);

      const response = await fetch(`/api/tokens/${id}/trade`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    type: "sell",
    amount: sellAmount,
    wallet: publicKey.toBase58(),
  }),
});

const data = await response.json();

if (data.success) {
  window.location.reload();
  return;
}

alert(data.error || "sell failed");
      

      const result = await response.json();

      if (!response.ok) {
        alert(result.error || "Sell failed");
        return;
      }

      setActiveTrade(null);
      setSellAmount("");
      await loadToken();
      alert("Sell successful");
    } catch (error) {
      console.error("sell error:", error);
      alert("Sell failed");
    } finally {
      setLoadingTrade(false);
    }
  };
  const handleGraduateToken = async () => {
  if (!token || !id) return;

  if (!canGraduate) {
    alert("Token has not reached graduation target yet.");
    return;
  }

  try {
    const response = await fetch(`/api/tokens/${id}/graduate`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const text = await response.text();
    const result = text ? JSON.parse(text) : null;

    if (!response.ok) {
      alert(result?.error || "Failed to graduate token");
      return;
    }

    await loadToken();
    alert("Token graduated successfully");
  } catch (error) {
    console.error("graduate error:", error);
    alert("Failed to graduate token");
  }
};

  if (loading) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center">
        <p>Loading token...</p>
      </main>
    );
  }

  if (!token) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center">
        <p>Token not found</p>
      </main>
    );
  }
  const creatorBondValue = Number(token?.creator_bond || 0);
const tokenVolumeValue = Number(token?.volume || 0);
const tokenBuysValue = Number(token?.buys || 0);
const tokenSellsValue = Number(token?.sells || 0);

const creatorReputationScore =
  (creatorBondValue > 0 ? 25 : 0) +
  (creatorBondValue >= 1 ? 15 : 0) +
  (token?.trading_live ? 15 : 0) +
  (tokenVolumeValue > 0 ? 15 : 0) +
  (tokenBuysValue + tokenSellsValue > 0 ? 15 : 0) +
  (Number(userBalance || 0) >= 1000 ? 15 : 5);

const creatorReputationLabel =
  creatorReputationScore >= 80
    ? "Strong"
    : creatorReputationScore >= 50
    ? "Building"
    : "New Creator";

    const graduationTargetSol = 10;
const currentSolReserve = Number(token.sol_reserve || 0);
const graduationProgress = Math.min(
  100,
  Math.round((currentSolReserve / graduationTargetSol) * 100)
);
const isGraduated = Boolean(token.graduated) || graduationProgress >= 100;
const canGraduate = graduationProgress >= 100 && !token.graduated;
const exitFeeBpsValue = Number(token.exit_fee_bps || 100);
const exitFeePercent = exitFeeBpsValue / 100;

const platformFeeEarned = Number(token.platform_fee_earned || 0);
const creatorFeeEarned = Number(token.creator_fee_earned || 0);
const graduationFeeEarned = Number(token.graduation_fee_earned || 0);
const totalFeeEarned =
  platformFeeEarned + creatorFeeEarned + graduationFeeEarned;
  const fairLaunchEnabled = Boolean(token.fair_launch_enabled ?? true);
const maxBuySol = Number(token.max_buy_sol || 0.5);
const maxSellPercent = Number(token.max_sell_percent || 25);
const cooldownSeconds = Number(token.trade_cooldown_seconds || 15);
const handleRetryOnChainMint = async () => {
  if (!token) return;

  try {
    setRetryingMint(true);
    setRetryStatus("Checking wallet...");

    if (!connected || !publicKey) {
      alert("Please connect Phantom first.");
      setRetryingMint(false);
      setRetryStatus("");
      return;
    }

    setRetryStatus("Checking devnet SOL balance...");
    const balance = await connection.getBalance(publicKey);

    if (balance < 0.02 * 1_000_000_000) {
      setRetryingMint(false);
      setRetryStatus("You still need devnet SOL before retrying on-chain mint.");
      alert("You need devnet SOL to retry on-chain mint.");
      return;
    }

    setRetryStatus("Creating SPL token on devnet...");

    const decimals = 6;
    const mintKeypair = Keypair.generate();
    const lamports = await getMinimumBalanceForRentExemptMint(connection);

    const tokenAccount = await getAssociatedTokenAddress(
      mintKeypair.publicKey,
      publicKey
    );

    const [metadataAccount] = PublicKey.findProgramAddressSync(
      [
        new TextEncoder().encode("metadata"),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        mintKeypair.publicKey.toBuffer(),
      ],
      TOKEN_METADATA_PROGRAM_ID
    );

    const supplyNumber = Number(token.supply || 1000000);
    const tokenAmount =
      BigInt(Math.floor(supplyNumber)) * BigInt(10) ** BigInt(decimals);

    const transaction = new Transaction().add(
      SystemProgram.createAccount({
        fromPubkey: publicKey,
        newAccountPubkey: mintKeypair.publicKey,
        space: MINT_SIZE,
        lamports,
        programId: TOKEN_PROGRAM_ID,
      }),
      createInitializeMintInstruction(
        mintKeypair.publicKey,
        decimals,
        publicKey,
        publicKey
      ),
      createCreateMetadataAccountV3Instruction(
        {
          metadata: metadataAccount,
          mint: mintKeypair.publicKey,
          mintAuthority: publicKey,
          payer: publicKey,
          updateAuthority: publicKey,
        },
        {
          createMetadataAccountArgsV3: {
            data: {
              name: token.name.slice(0, 32),
              symbol: token.symbol.slice(0, 10).toUpperCase(),
              uri: "",
              sellerFeeBasisPoints: 0,
              creators: null,
              collection: null,
              uses: null,
            },
            isMutable: true,
            collectionDetails: null,
          },
        }
      ),
      createAssociatedTokenAccountInstruction(
        publicKey,
        tokenAccount,
        publicKey,
        mintKeypair.publicKey
      ),
      createMintToInstruction(
        mintKeypair.publicKey,
        tokenAccount,
        publicKey,
        tokenAmount
      )
    );

    transaction.feePayer = publicKey;
    transaction.recentBlockhash = (
      await connection.getLatestBlockhash()
    ).blockhash;

    transaction.partialSign(mintKeypair);

    const launchTxSignature = await sendTransaction(transaction, connection);

    setRetryStatus("Confirming transaction...");
    await connection.confirmTransaction(launchTxSignature, "confirmed");

    const mintAddress = mintKeypair.publicKey.toBase58();

    setRetryStatus("Updating DegenX token record...");

    const response = await fetch(`/api/tokens/${token.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mint_address: mintAddress,
        launch_tx_signature: launchTxSignature,
        chain: "solana-devnet",
        onchain_status: "minted",
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      alert(result?.error || "Token minted, but failed to update DegenX.");
      setRetryingMint(false);
      setRetryStatus("Minted on-chain, but database update failed.");
      return;
    }

    setToken(result.token);
    setRetryStatus("On-chain mint complete.");
    setRetryingMint(false);
  } catch (error) {
    console.error("RETRY ON-CHAIN MINT ERROR:", error);
    setRetryingMint(false);
    setRetryStatus("Retry mint failed. Please try again.");
    alert("Retry mint failed. Make sure Phantom is on Devnet and has devnet SOL.");
  }
};

  return (
  <main className="min-h-screen bg-black px-4 py-6 text-white md:px-8">
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 lg:grid-cols-[1fr_380px]">
      {/* LEFT SIDE */}
      <section className="space-y-5">
        {/* Token Header */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              {(token as any).logo_url ? (
                <img
                  src={(token as any).logo_url}
                  alt={token.name}
                  className="h-20 w-20 rounded-2xl border border-zinc-800 object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 text-3xl font-black">
                  {token.symbol?.charAt(0)}
                </div>
              )}

              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-3xl font-black tracking-tight">
                    {token.name}
                  </h1>
                  <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs font-bold text-zinc-400">
                    ${token.symbol}
                  </span>
                </div>

                <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-400">
                  {token.description || "No description provided."}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
  {(token as any).website && (
    <a
      href={(token as any).website}
      target="_blank"
      rel="noreferrer"
      className="rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-black uppercase tracking-[0.2em] text-zinc-200 hover:border-green-500/50 hover:text-green-300"
    >
      Website
    </a>
  )}

  {(token as any).twitter && (
    <a
      href={(token as any).twitter}
      target="_blank"
      rel="noreferrer"
      className="rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-black uppercase tracking-[0.2em] text-zinc-200 hover:border-green-500/50 hover:text-green-300"
    >
      X / Twitter
    </a>
  )}

  {(token as any).telegram && (
    <a
      href={(token as any).telegram}
      target="_blank"
      rel="noreferrer"
      className="rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-black uppercase tracking-[0.2em] text-zinc-200 hover:border-green-500/50 hover:text-green-300"
    >
      Telegram
    </a>
  )}
</div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-green-500/30 bg-green-500/10 px-3 py-1 text-xs font-bold text-green-400">
                    Fair Launch Guard Active
                  </span>

                  <span className="rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-bold text-orange-300">
                    Creator Bond: {Number((token as any).creator_bond_locked || 0).toFixed(2)} SOL
                  </span>

                  <span className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs font-bold text-zinc-300">
                    {token.trading_live ? "Trading Live" : "Trading Locked"}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => navigator.clipboard.writeText(window.location.href)}
              className="rounded-xl border border-zinc-700 px-5 py-3 text-sm font-bold text-white hover:bg-zinc-900"
            >
              Share
            </button>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-xl border border-zinc-800 bg-black p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                Market Cap
              </p>
              <p className="mt-2 text-xl font-black">
                ${Number(stats?.marketCap || 0).toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-black p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                Price
              </p>
              <p className="mt-2 text-xl font-black">
                ${Number(stats?.price || 0).toFixed(6)}
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-black p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                Volume
              </p>
              <p className="mt-2 text-xl font-black">
                {Number(stats?.volume || 0).toFixed(2)} SOL
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-black p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                Fees Earned
              </p>
              <p className="mt-2 text-xl font-black text-green-400">
                {Number((token as any).fees_earned_sol || 0).toFixed(4)} SOL
              </p>
            </div>
          </div>
        </div>

        {/* Chart */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black">Chart</h2>
              <p className="text-sm text-zinc-500">
                Simulated bonding curve price movement
              </p>
            </div>

            <span className="rounded-lg border border-zinc-800 bg-black px-3 py-1 text-xs font-bold text-zinc-400">
              DegenX Curve
            </span>
          </div>

          <TokenTradingViewChart data={chartData} />
        </div>

        {/* Bonding Progress */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-black">Bonding Curve Progress</h2>
            <span className="text-sm font-bold text-green-400">
              {graduationProgress}%
            </span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-green-400"
              style={{ width: `${graduationProgress}%` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-sm text-zinc-500">
            <span>Current reserve: {Number(token.sol_reserve || 0).toFixed(2)} SOL</span>
            <span>Target: 10 SOL</span>
          </div>
        </div>
        <PredictionBattleCard
  tokenId={(token as any).id}
  tokenSymbol={(token as any).symbol}
/>

       {/* Holder-Gated Alpha */}
<div
  className={`rounded-2xl border p-5 ${
    Number(userBalance || 0) >= 1000
      ? "border-green-500/30 bg-green-500/10"
      : "border-purple-500/30 bg-purple-500/10"
  }`}
>
  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
    <div>
      <p
        className={`text-xs font-black uppercase tracking-[0.25em] ${
          Number(userBalance || 0) >= 1000
            ? "text-green-300"
            : "text-purple-300"
        }`}
      >
        Holder-Gated Alpha
      </p>

      <h2 className="mt-2 text-2xl font-black">
        {Number(userBalance || 0) >= 1000
          ? "Alpha Vault Unlocked"
          : "Hold 1,000 tokens to unlock"}
      </h2>

      <p
        className={`mt-2 max-w-2xl text-sm leading-6 ${
          Number(userBalance || 0) >= 1000
            ? "text-green-100/70"
            : "text-purple-100/70"
        }`}
      >
        {Number(userBalance || 0) >= 1000
          ? "You qualify for holder-only creator updates, private links, and future alpha drops."
          : "Buy and hold at least 1,000 tokens to access private creator alpha for this token."}
      </p>
    </div>

    <div className="rounded-xl border border-white/10 bg-black px-4 py-3 text-right">
      <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
        Your Balance
      </p>
      <p className="mt-1 text-xl font-black text-white">
        {Number(userBalance || 0).toLocaleString()}
      </p>
      <p
        className={`mt-1 text-xs font-bold ${
          Number(userBalance || 0) >= 1000
            ? "text-green-400"
            : "text-purple-300"
        }`}
      >
        {Number(userBalance || 0) >= 1000 ? "Unlocked" : "Locked"}
      </p>
    </div>
  </div>

  <div className="mt-5">
    <div className="mb-2 flex items-center justify-between text-xs font-bold text-zinc-400">
      <span>Progress to unlock</span>
      <span>{Math.min(100, Math.floor((Number(userBalance || 0) / 1000) * 100))}%</span>
    </div>

    <div className="h-3 overflow-hidden rounded-full bg-black">
      <div
        className={`h-full rounded-full ${
          Number(userBalance || 0) >= 1000 ? "bg-green-400" : "bg-purple-400"
        }`}
        style={{
          width: `${Math.min(100, Math.floor((Number(userBalance || 0) / 1000) * 100))}%`,
        }}
      />
    </div>
  </div>

  {Number(userBalance || 0) >= 1000 ? (
    <div className="mt-5 rounded-xl border border-green-500/20 bg-black p-4">
      <p className="text-xs font-black uppercase tracking-[0.2em] text-green-400">
        Unlocked Alpha
      </p>
      <p className="mt-2 text-sm leading-6 text-zinc-300">
        Creator alpha room unlocked. Private announcements, holder updates, and exclusive links will appear here.
      </p>
    </div>
  ) : (
    <div className="mt-5 rounded-xl border border-purple-500/20 bg-black p-4">
      <p className="text-xs font-black uppercase tracking-[0.2em] text-purple-300">
        Locked
      </p>
      <p className="mt-2 text-sm leading-6 text-zinc-400">
        You need {Math.max(0, 1000 - Number(userBalance || 0)).toLocaleString()} more tokens to unlock this section.
      </p>
    </div>
  )}
</div>

        {/* Recent Activity */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-black">Recent Activity</h2>
            <span className="text-xs font-bold text-zinc-500">
              Buys / Sells / Launch Events
            </span>
          </div>

          {activity && activity.length > 0 ? (
            <div className="space-y-3">
              {activity.slice(0, 8).map((item: any, index: number) => (
                <div
                  key={item.id || index}
                  className="flex items-center justify-between rounded-xl border border-zinc-800 bg-black p-4"
                >
                  <div>
                    <p className="font-bold text-white">
                      {item.type || "Activity"}
                    </p>
                    <p className="text-sm text-zinc-500">
                      {item.wallet
                        ? `${item.wallet.slice(0, 4)}...${item.wallet.slice(-4)}`
                        : "Unknown wallet"}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-bold text-green-400">
                      {Number(item.amount_sol || 0).toFixed(3)} SOL
                    </p>
                    <p className="text-xs text-zinc-500">
                      {item.created_at
                        ? new Date(item.created_at).toLocaleTimeString()
                        : "Now"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-zinc-800 bg-black p-8 text-center">
              <p className="font-bold text-zinc-300">No activity yet</p>
              <p className="mt-2 text-sm text-zinc-500">
                Trades and launch events will appear here.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* RIGHT SIDE */}
      <aside className="space-y-5">
        {/* Trading Panel */}
<div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
  <div className="mb-4 grid grid-cols-2 rounded-xl bg-black p-1">
    <button className="rounded-lg bg-green-400 px-4 py-3 text-sm font-black text-black">
      Buy
    </button>

    <button className="rounded-lg px-4 py-3 text-sm font-black text-zinc-500">
      Sell
    </button>
  </div>

  <div className="space-y-4">
    {/* Buy */}
    <div className="rounded-xl border border-zinc-800 bg-black p-4">
      <div className="mb-2 flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
          You Pay
        </label>
        <span className="text-xs font-bold text-zinc-500">SOL</span>
      </div>

      <input
        type="number"
        value={buyAmount}
        onChange={(e) => setBuyAmount(e.target.value)}
        placeholder="0.00"
        className="w-full bg-transparent text-4xl font-black text-white outline-none placeholder:text-zinc-700"
      />

      <div className="mt-4 grid grid-cols-4 gap-2">
        {["0.02", "0.1", "0.5", "1"].map((amount) => (
          <button
            key={amount}
            type="button"
            onClick={() => setBuyAmount(amount)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-bold text-zinc-400 hover:border-green-400 hover:text-green-400"
          >
            {amount}
          </button>
        ))}
      </div>
    </div>

    <button
      onClick={handleBuyToken}
      disabled={!connected || !publicKey}
      className="w-full rounded-xl bg-green-400 px-5 py-4 text-sm font-black text-black hover:bg-green-300 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
    >
      {connected ? "Buy Token" : "Connect Wallet to Trade"}
    </button>

    {/* Sell */}
    <div className="rounded-xl border border-zinc-800 bg-black p-4">
      <div className="mb-2 flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
          Sell Amount
        </label>
        <span className="text-xs font-bold text-zinc-500">${token.symbol}</span>
      </div>

      <input
        type="number"
        value={sellAmount}
        onChange={(e) => setSellAmount(e.target.value)}
        placeholder="0.00"
        className="w-full bg-transparent text-4xl font-black text-white outline-none placeholder:text-zinc-700"
      />

      <div className="mt-4 grid grid-cols-4 gap-2">
        {["25", "50", "75", "100"].map((percent) => (
          <button
            key={percent}
            type="button"
            onClick={() => {
              const balance = Number(userBalance || 0);
              setSellAmount(((balance * Number(percent)) / 100).toString());
            }}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-bold text-zinc-400 hover:border-red-400 hover:text-red-400"
          >
            {percent}%
          </button>
        ))}
      </div>
    </div>

    <button
      onClick={handleSellToken}
      disabled={!connected || !publicKey}
      className="w-full rounded-xl border border-red-500/40 bg-red-500/10 px-5 py-4 text-sm font-black text-red-300 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:border-zinc-800 disabled:bg-zinc-900 disabled:text-zinc-600"
    >
      {connected ? "Sell Token" : "Connect Wallet to Sell"}
    </button>

    <div className="rounded-xl border border-zinc-800 bg-black p-4 text-xs text-zinc-500">
      <div className="flex justify-between">
        <span>Your Balance</span>
        <span className="font-bold text-white">
          {Number(userBalance || 0).toLocaleString()} ${token.symbol}
        </span>
      </div>

      <div className="mt-2 flex justify-between">
        <span>Current Price</span>
        <span className="font-bold text-white">
          ${Number(stats?.price || 0).toFixed(6)}
        </span>
      </div>
    </div>
  </div>
</div>

        {/* Creator Conviction Vault */}
        <div className="rounded-2xl border border-orange-500/30 bg-orange-500/10 p-5">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-orange-300">
            Creator Conviction Vault
          </p>

          <h2 className="mt-3 text-3xl font-black text-white">
            {Number((token as any).creator_bond_locked || 0).toFixed(2)} SOL
          </h2>

          <p className="mt-2 text-sm text-orange-100/70">
            Creator bond publicly shows skin-in-the-game before buyers enter.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-orange-500/20 bg-black p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                Status
              </p>
              <p className="mt-2 font-black text-green-400">
                {(token as any).creator_bond_locked ? "Locked" : "Recorded"}
              </p>
            </div>

            <div className="rounded-xl border border-orange-500/20 bg-black p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                Level
              </p>
              <p className="mt-2 font-black text-orange-300">
                {Number((token as any).creator_bond || 0) >= 5
  ? "Degen"
  : Number((token as any).creator_bond || 0) >= 1
  ? "Strong"
  : "Starter"}
              </p>
            </div>
          </div>
        </div>

        {/* Simple Safety */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <h2 className="text-lg font-black">Safety</h2>

          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-green-500/20 bg-green-500/10 p-4">
              <span className="text-sm font-bold text-zinc-300">
                Fair Launch Guard
              </span>
              <span className="text-sm font-black text-green-400">
                Active
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-black p-4">
              <span className="text-sm font-bold text-zinc-300">
                Max Buy
              </span>
              <span className="text-sm font-black">
                {token.max_buy_sol || "0.5"} SOL
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-black p-4">
              <span className="text-sm font-bold text-zinc-300">
                Exit Fee
              </span>
              <span className="text-sm font-black text-green-400">
                1.00%
              </span>
            </div>
          </div>
        </div>

        {/* Token Info */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <h2 className="text-lg font-black">Token Information</h2>

          <div className="mt-4 space-y-4 text-sm">
            <div>
              <p className="text-zinc-500">Creator</p>
              <p className="mt-1 break-all font-bold text-zinc-200">
                {token.creator_wallet}
              </p>
            </div>

            <div>
              <p className="text-zinc-500">Supply</p>
              <p className="mt-1 font-bold text-zinc-200">
                {Number(token.supply || 0).toLocaleString()}
              </p>
            </div>

            <div>
              <p className="text-zinc-500">Mint Status</p>
              <p className="mt-1 font-bold text-zinc-200">
                {token.onchain_status || "offchain"}
              </p>
            </div>

            {token.mint_address && (
              <div>
                <p className="text-zinc-500">Mint Address</p>
                <p className="mt-1 break-all font-bold text-zinc-200">
                  {token.mint_address}
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  </main>
);
}