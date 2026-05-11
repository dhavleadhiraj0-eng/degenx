import { NextResponse } from "next/server";
import { supabaseServer } from "../../../lib/supabase/server";

export async function GET() {
  const { data, error } = await supabaseServer
  .from("tokens")
  .select("*")
  .order("created_at", { ascending: false })
  .limit(20);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ tokens: data || [] });
}
export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";

    let body: any = {};

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();

      body = {
        name: formData.get("name"),
        symbol: formData.get("symbol"),
        description: formData.get("description"),
        supply: formData.get("supply"),
        website: formData.get("website"),
        twitter: formData.get("twitter"),
        telegram: formData.get("telegram"),
        logo_url: formData.get("logo_url"),
        creator_wallet: formData.get("creator_wallet"),
        creator_bond: formData.get("creator_bond"),
      };
    } else {
      body = await request.json();
    }

    const supplyNumber = Number(body.supply || 1000000);
    const creatorBondNumber = Number(body.creator_bond || 0);
    const initialSolReserve = 1;
    const initialTokenReserve = supplyNumber;
    const initialPrice = initialSolReserve / initialTokenReserve;

    const { data, error } = await supabaseServer
      .from("tokens")
      .insert({
        name: body.name,
        symbol: body.symbol,
        description: body.description || "",
        supply: supplyNumber,
        website: body.website || "",
        twitter: body.twitter || "",
        telegram: body.telegram || "",
        logo_url: body.logo_url || "",
        creator_wallet: body.creator_wallet || body.creatorWallet || "demo-wallet",
creator_bond: creatorBondNumber,
trading_live: true,
fair_launch_enabled: true,
max_buy_sol: 0.5,
max_sell_percent: 25,
trade_cooldown_seconds: 15,
        sol_reserve: initialSolReserve,
        token_reserve: initialTokenReserve,
        price: initialPrice,
        volume: 0,
        buys: 0,
        sells: 0,
        mint_address: body.mint_address || null,
launch_tx_signature: body.launch_tx_signature || null,
chain: body.chain || "solana-devnet",
onchain_status: body.onchain_status || "offchain",

creator_bond_tx_signature: body.creator_bond_tx_signature || null,
creator_bond_locked: body.creator_bond_locked || false,
creator_bond_wallet: body.creator_bond_wallet || null,
creator_bond_amount_sol: body.creator_bond_amount_sol || 0,
      })
      .select("*")
      .single();

    if (error) {
      console.error("CREATE TOKEN ERROR:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ token: data });
  } catch (error: any) {
    console.error("CREATE TOKEN SERVER ERROR:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create token" },
      { status: 500 }
    );
  }
}