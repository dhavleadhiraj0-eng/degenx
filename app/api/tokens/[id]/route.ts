import { NextResponse } from "next/server";
import { supabaseServer } from "../../../../lib/supabase/server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(req: Request, context: RouteContext) {
  const { id } = await context.params;

  const { data: token, error } = await supabaseServer
    .from("tokens")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }

  const { data: activities } = await supabaseServer
    .from("activities")
    .select("*")
    .eq("token_id", id)
    .order("created_at", { ascending: false })
    .limit(20);

  return NextResponse.json({
    token,
    activities: activities || [],
  });
}
export async function PATCH(req: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    const updateData: any = {};

    if (body.trading_live !== undefined) {
      updateData.trading_live = body.trading_live;
    }

    if (body.mint_address !== undefined) {
      updateData.mint_address = body.mint_address;
    }

    if (body.launch_tx_signature !== undefined) {
      updateData.launch_tx_signature = body.launch_tx_signature;
    }

    if (body.chain !== undefined) {
      updateData.chain = body.chain;
    }

    if (body.onchain_status !== undefined) {
      updateData.onchain_status = body.onchain_status;
    }
    if (body.creator_bond_tx_signature !== undefined) {
  updateData.creator_bond_tx_signature = body.creator_bond_tx_signature;
}

if (body.creator_bond_locked !== undefined) {
  updateData.creator_bond_locked = body.creator_bond_locked;
}

if (body.creator_bond_wallet !== undefined) {
  updateData.creator_bond_wallet = body.creator_bond_wallet;
}

if (body.creator_bond_amount_sol !== undefined) {
  updateData.creator_bond_amount_sol = body.creator_bond_amount_sol;
}

    const { data, error } = await supabaseServer
      .from("tokens")
      .update(updateData)
      .eq("id", id)
      .select("*");

    if (error) {
      console.error("UPDATE TOKEN ERROR:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data || data.length === 0) {
      console.error("UPDATE TOKEN ERROR: token not found", id);
      return NextResponse.json(
        { error: "Token not found or could not be updated" },
        { status: 404 }
      );
    }

    return NextResponse.json({ token: data[0] });
  } catch (error: any) {
    console.error("UPDATE TOKEN SERVER ERROR:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update token" },
      { status: 500 }
    );
  }
}