import { supabaseServer } from "../../../lib/supabase/server";

export async function GET() {
  const { data, error } = await supabaseServer
    .from("tokens")
    .select("*")
    .order("volume", { ascending: false })
    .order("buys", { ascending: false })
    .limit(20);

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ tokens: data || [] });
}