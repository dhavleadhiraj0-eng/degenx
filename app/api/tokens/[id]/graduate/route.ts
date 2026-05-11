import { NextRequest, NextResponse } from "next/server";
import { supabaseServer as supabase } from "../../../../../lib/supabase/server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

    const { data: token, error: tokenError } = await supabase
      .from("tokens")
      .select("*")
      .eq("id", id)
      .single();

    if (tokenError || !token) {
      return NextResponse.json({ error: "Token not found" }, { status: 404 });
    }

    const graduationTargetSol = 10;
    const currentSolReserve = Number(token.sol_reserve || 0);

    if (token.graduated) {
      return NextResponse.json({
        success: true,
        token,
        message: "Token already graduated",
      });
    }

    if (currentSolReserve < graduationTargetSol) {
      return NextResponse.json(
        {
          error: `Token needs ${graduationTargetSol} SOL reserve to graduate`,
          currentSolReserve,
          graduationTargetSol,
        },
        { status: 400 }
      );
    }

    const { data: updatedToken, error: updateError } = await supabase
      .from("tokens")
      .update({
        graduated: true,
        graduated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    await supabase.from("activities").insert({
      token_id: id,
      wallet: token.creator_wallet || "platform",
      type: "graduate",
      amount: currentSolReserve,
      symbol: token.symbol,
      text: `${token.symbol} graduated into premium market status`,
    });

    return NextResponse.json({
      success: true,
      token: updatedToken,
    });
  } catch (error) {
    console.error("Graduate token error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}