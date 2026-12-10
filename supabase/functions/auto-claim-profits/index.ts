import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const CYCLE_MS = 24 * 60 * 60 * 1000;

// Rebate distribution is part of claim_investment_atomic, never a separate balance write.

interface Investment {
  id: string;
  user_id: string;
  product_name: string;
  daily_income: number;
  last_claimed_at: string | null;
  created_at: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceKey);
  const json = (b: unknown, status = 200) =>
    new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  // Auth: service-role caller (scheduler) may process everyone; a signed-in user only their own investments.
  const authHeader = req.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);
  const token = authHeader.slice(7);
  let scopeUserId: string | null = null;
  if (token !== serviceKey) {
    const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data, error } = await userClient.auth.getClaims(token);
    if (error || !data?.claims?.sub) return json({ error: "Unauthorized" }, 401);
    scopeUserId = String(data.claims.sub);
  }

  try {
    let q = admin
      .from("investments")
      .select("id,user_id,product_name,daily_income,last_claimed_at,created_at")
      .eq("status", "active")
      .gt("days_remaining", 0);
    if (scopeUserId) q = q.eq("user_id", scopeUserId);
    const { data: invs, error } = await q;

    if (error) throw error;

    const now = Date.now();
    const due = (invs as Investment[]).filter((inv) => {
      const ref = inv.last_claimed_at || inv.created_at;
      if (!ref) return false;
      return now >= new Date(ref).getTime() + CYCLE_MS;
    });

    let claimed = 0;
    let totalPaid = 0;
    const users = new Set<string>();

    for (const inv of due) {
      // Atomic claim: locks row, updates investment, inserts transaction, adds to balance.
      const { data: result, error: rpcErr } = await admin.rpc("claim_investment_atomic", {
        _investment_id: inv.id,
      });
      if (rpcErr) {
        console.error("claim_investment_atomic error", inv.id, rpcErr);
        continue;
      }
      const res: any = result;
      if (!res?.claimed) continue;

      const amount = Number(res.amount);
      claimed++;
      totalPaid += amount;
      users.add(inv.user_id);

      // The claim RPC credits Level A/B/C rebates atomically with the profit.
    }

    return new Response(
      JSON.stringify({ success: true, claimed, totalPaid, users: users.size }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("auto-claim error:", e);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

