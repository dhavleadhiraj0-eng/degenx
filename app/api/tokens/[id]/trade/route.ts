import { NextRequest, NextResponse } from "next/server";
import { supabaseServer as supabase } from "../../../../../lib/supabase/server";
import { buyTokens, sellTokens } from "../../../../../lib/bondingCurve";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const tokenId = id;

    const body = await req.json();
    const { type, amount, wallet } = body;

    if (!type || !amount || !wallet) {
      return NextResponse.json(
        { error: "Missing type, amount, or wallet" },
        { status: 400 }
      );
    }

    const tradeAmount = Number(amount);
    

    if (tradeAmount <= 0) {
      return NextResponse.json(
        { error: "Amount must be greater than 0" },
        { status: 400 }
      );
    }

    const { data: token, error: tokenError } = await supabase
      .from("tokens")
      .select("*")
      .eq("id", tokenId)
      .single();

    if (tokenError || !token) {
      return NextResponse.json({ error: "Token not found" }, { status: 404 });
    }
    const fairLaunchEnabled = Boolean(token.fair_launch_enabled ?? true);
const maxBuySol = Number(token.max_buy_sol || 0.5);
const maxSellPercent = Number(token.max_sell_percent || 25);
const cooldownSeconds = Number(token.trade_cooldown_seconds || 15);
if (fairLaunchEnabled && cooldownSeconds > 0) {
  const cooldownSince = new Date(
    Date.now() - cooldownSeconds * 1000
  ).toISOString();

  const { data: recentTrade } = await supabase
    .from("activities")
    .select("id, created_at")
    .eq("token_id", tokenId)
    .eq("wallet", wallet)
    .in("type", ["buy", "sell"])
    .gte("created_at", cooldownSince)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (recentTrade) {
    return NextResponse.json(
      {
        error: `Fair Launch Guard: wait ${cooldownSeconds} seconds between trades.`,
      },
      { status: 400 }
    );
  }
}

if (fairLaunchEnabled && type === "buy" && tradeAmount > maxBuySol) {
  return NextResponse.json(
    {
      error: `Fair Launch Guard: max buy is ${maxBuySol} SOL per trade.`,
    },
    { status: 400 }
  );
}

    if (!token.trading_live) {
      return NextResponse.json(
        { error: "Trading is not live yet" },
        { status: 400 }
      );
    }

    if (type === "buy") {
      const result = buyTokens(
        tradeAmount,
        Number(token.sol_reserve || 30),
        Number(token.token_reserve || 1000000000)
      );

      const { data: existingHolding } = await supabase
        .from("holdings")
        .select("*")
        .eq("wallet", wallet)
        .eq("token_id", tokenId)
        .maybeSingle();

      if (existingHolding) {
        await supabase
          .from("holdings")
          .update({
            balance: Number(existingHolding.balance || 0) + result.tokensOut,
          })
          .eq("id", existingHolding.id);
      } else {
        await supabase.from("holdings").insert({
          wallet,
          token_id: tokenId,
          balance: result.tokensOut,
        });
      }

      await supabase
        .from("tokens")
        .update({
          sol_reserve: result.newSolReserve,
          token_reserve: result.newTokenReserve,
          price: result.newPrice,
          volume: Number(token.volume || 0) + tradeAmount,
          buys: Number(token.buys || 0) + 1,
        })
        .eq("id", tokenId);

      await supabase.from("price_history").insert({
        token_id: tokenId,
        price: result.newPrice,
      });

      await supabase.from("activities").insert({
  token_id: tokenId,
  wallet,
  type,
  amount: tradeAmount,
  symbol: token.symbol,
  text:
    type === "buy"
      ? `Someone bought ${tradeAmount} SOL worth of ${token.symbol}`
      : `Someone sold ${tradeAmount} SOL worth of ${token.symbol}`,
});

      return NextResponse.json({
        success: true,
        type: "buy",
        tokensReceived: result.tokensOut,
        newPrice: result.newPrice,
      });
    }

    if (type === "sell") {
      const { data: holding } = await supabase
        .from("holdings")
        .select("*")
        .eq("wallet", wallet)
        .eq("token_id", tokenId)
        .maybeSingle();

      if (!holding || Number(holding.balance || 0) < tradeAmount) {
        return NextResponse.json(
          { error: "Not enough token balance" },
          { status: 400 }
        );
      }
      if (fairLaunchEnabled) {
  const currentBalance = Number(holding.balance || 0);
  const maxSellAmount = currentBalance * (maxSellPercent / 100);

  if (tradeAmount > maxSellAmount) {
    return NextResponse.json(
      {
        error: `Fair Launch Guard: max sell is ${maxSellPercent}% of your holdings per trade.`,
      },
      { status: 400 }
    );
  }
}

      const result = sellTokens(
        tradeAmount,
        Number(token.sol_reserve || 30),
        Number(token.token_reserve || 1000000000)
      );
      const exitFeeBps = Number(token.exit_fee_bps || 100);

const grossSolOut = Number(result.solOut || 0);
const exitFee = grossSolOut * (exitFeeBps / 10000);

const platformFee = exitFee * 0.5;
const creatorFee = exitFee * 0.3;
const graduationFee = exitFee * 0.2;

const userSolOut = grossSolOut - exitFee;

      await supabase
        .from("holdings")
        .update({
          balance: Number(holding.balance || 0) - tradeAmount,
        })
        .eq("id", holding.id);

      await supabase
  .from("tokens")
  .update({
    sol_reserve: result.newSolReserve,
    token_reserve: result.newTokenReserve,
    price: result.newPrice,
    volume: Number(token.volume || 0) + grossSolOut,
    sells: Number(token.sells || 0) + 1,

    platform_fee_earned:
      Number(token.platform_fee_earned || 0) + platformFee,

    creator_fee_earned:
      Number(token.creator_fee_earned || 0) + creatorFee,

    graduation_fee_earned:
      Number(token.graduation_fee_earned || 0) + graduationFee,
  })
  .eq("id", tokenId);

      await supabase.from("price_history").insert({
        token_id: tokenId,
        price: result.newPrice,
      });

      await supabase.from("activities").insert({
  token_id: tokenId,
  wallet,
  type,
  amount: tradeAmount,
  symbol: token.symbol,
  text:
  type === "buy"
    ? `Someone bought ${tradeAmount} SOL worth of ${token.symbol}`
    : `Someone sold ${tradeAmount} ${token.symbol} and received ${userSolOut.toFixed(
        4
      )} SOL after ${exitFeeBps / 100}% exit fee`,
});

      return NextResponse.json({
  success: true,
  type: "sell",
  solReceived: userSolOut,
  grossSolOut,
  exitFee,
  platformFee,
  creatorFee,
  graduationFee,
  exitFeeBps,
  newPrice: result.newPrice,
});
    }

    return NextResponse.json({ error: "Invalid trade type" }, { status: 400 });
  } catch (error) {
    console.error("Trade error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}