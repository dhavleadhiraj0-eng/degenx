import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const tokenId = id;
    const body = await request.json();

    const { wallet, side } = body;

    if (!wallet) {
      return NextResponse.json(
        { error: "Wallet is required" },
        { status: 400 }
      );
    }

    if (!["whales", "cult"].includes(side)) {
      return NextResponse.json(
        { error: "Invalid side" },
        { status: 400 }
      );
    }

    const { data: battle, error: battleError } = await supabaseServer
      .from("prediction_battles")
      .select("*")
      .eq("token_id", tokenId)
      .single();

    if (battleError || !battle) {
      return NextResponse.json(
        { error: "Prediction battle not found" },
        { status: 404 }
      );
    }

    if (battle.status !== "active") {
      return NextResponse.json(
        { error: "Prediction battle is not active" },
        { status: 400 }
      );
    }

    const { error: voteError } = await supabaseServer
      .from("prediction_votes")
      .insert({
        battle_id: battle.id,
        token_id: tokenId,
        wallet,
        side,
      });

    if (voteError) {
      if (
        voteError.code === "23505" ||
        voteError.message.toLowerCase().includes("duplicate")
      ) {
        return NextResponse.json(
          { error: "You already joined this prediction battle" },
          { status: 400 }
        );
      }

      return NextResponse.json(
        { error: voteError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Joined ${side.toUpperCase()} path`,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Vote failed" },
      { status: 500 }
    );
  }
}