import { PAYLABS_CHANNELS, corsHeadersLocal } from "../_shared/paylabs.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeadersLocal, "Content-Type": "application/json" },
  });

Deno.serve((req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeadersLocal });

  const channels = PAYLABS_CHANNELS.map((c) => ({
    group: c.group === "QRIS" ? "QRIS" : c.group === "VA" ? "Virtual Account" : "E-Wallet",
    code: c.code,
    name: c.name,
    fee_amount: c.fee_amount,
    fee_percent: c.fee_percent,
    min_trx: c.min_trx,
    max_trx: c.max_trx,
    type_fee: c.type_fee,
    needs_phone: !!c.needs_phone,
  }));

  return json({ success: true, channels });
});
