import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const tokenId = id;

    const { data: token, error: tokenError } = await supabaseServer
      .from("tokens")
      .select("*")
      .eq("id", tokenId)
      .single();

    if (tokenError || !token) {
      return NextResponse.json({ error: "Token not found" }, { status: 404 });
    }

    let { data: battle } = await supabaseServer
      .from("prediction_battles")
      .select("*")
      .eq("token_id", tokenId)
      .maybeSingle();

    if (!battle) {
      const question = `Which path will $${token.symbol} complete first?`;

      const { data: createdBattle, error: createError } = await supabaseServer
        .from("prediction_battles")
        .insert({
          token_id: tokenId,
          question,
          whales_target_sol: 100,
          cult_target_holders: 1000,
          status: "active",
        })
        .select()
        .single();

      if (createError) {
        return NextResponse.json(
          { error: createError.message },
          { status: 500 }
        );
      }

      battle = createdBattle;
    }

    const { data: votes, error: votesError } = await supabaseServer
      .from("prediction_votes")
      .select("*")
      .eq("battle_id", battle.id);

    if (votesError) {
      return NextResponse.json(
        { error: votesError.message },
        { status: 500 }
      );
    }

    const wallet = request.nextUrl.searchParams.get("wallet");

    const userVote = wallet
      ? votes?.find((vote) => vote.wallet === wallet)
      : null;

    const whalesVotes =
      votes?.filter((vote) => vote.side === "whales").length || 0;

    const cultVotes =
      votes?.filter((vote) => vote.side === "cult").length || 0;

    const totalVotes = whalesVotes + cultVotes;

    const whalesCurrentSol = Number(
      token.volume || token.volume_sol || token.total_volume_sol || 0
    );

    const cultCurrentHolders = Number(
      token.holder_count || token.holders_count || token.total_holders || 0
    );

    return NextResponse.json({
      battle: {
        ...battle,
        whales_current_sol: whalesCurrentSol,
        cult_current_holders: cultCurrentHolders,
        whales_votes: whalesVotes,
        cult_votes: cultVotes,
        total_votes: totalVotes,
        whales_percent:
          totalVotes > 0 ? Math.round((whalesVotes / totalVotes) * 100) : 50,
        cult_percent:
          totalVotes > 0 ? Math.round((cultVotes / totalVotes) * 100) : 50,
      },
      userVote: userVote || null,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load prediction battle" },
      { status: 500 }
    );
  }
}