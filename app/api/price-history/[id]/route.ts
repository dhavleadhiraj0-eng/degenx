import { supabaseServer } from "../../../../lib/supabase/server";
type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(req: Request, context: RouteContext) {
  const { id } = await context.params;

  const { data, error } = await supabaseServer
    .from("price_history")
    .select("*")
    .eq("token_id", id)
    .order("created_at", { ascending: true });

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ history: data });
}