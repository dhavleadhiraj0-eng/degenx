import { supabaseServer } from "@/lib/supabase/server";

type RouteContext = {
  params: Promise<{ wallet: string }>;
};

export async function GET(_: Request, context: RouteContext) {
  try {
    const { wallet } = await context.params;

    const { data, error } = await supabaseServer
      .from("holdings")
      .select(`
        id,
        wallet,
        balance,
        token_id,
        tokens (
          id,
          name,
          symbol,
          description,
          supply,
          creator_wallet,
          created_at,
          trading_live,
          logo_url
        )
      `)
      .eq("wallet", wallet)
      .gt("balance", 0);

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
    const { data: createdTokens, error: createdTokensError } = await supabaseServer
  .from("tokens")
  .select("*")
  .eq("creator_wallet", wallet)
  .order("created_at", { ascending: false });

if (createdTokensError) {
  return Response.json(
    { error: createdTokensError.message },
    { status: 500 }
  );
}

    return Response.json({
  holdings: data || [],
  createdTokens: createdTokens || [],
});
  } catch (error) {
    console.error("PORTFOLIO ROUTE ERROR:", error);
    return Response.json({ error: "Portfolio route crashed" }, { status: 500 });
  }
}