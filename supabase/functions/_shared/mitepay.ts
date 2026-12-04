export const MITEPAY_BASE = Deno.env.get("MITEPAY_BASE_URL") || "https://api.mitepay.id";

const PAID = ["paid", "success", "settled", "completed", "successful"];
const FAILED = ["expired", "failed", "cancelled", "canceled", "rejected", "refunded"];

export const isPaidStatus = (s: string) => PAID.includes(s.toLowerCase());
export const isFailedStatus = (s: string) => FAILED.includes(s.toLowerCase());

export async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** RFC3339 UTC timestamp, second precision (matches Mitepay docs). */
export const mitepayTimestamp = () => new Date().toISOString().replace(/\.\d{3}Z$/, "Z");

/**
 * Signed request to Mitepay Public PG API.
 * Signature payload: METHOD\nPATH\nRAW_QUERY\nX-TIMESTAMP\nBODY
 * The exact rawBody string is both signed and sent (no re-serialization).
 */
export async function mitepayRequest(opts: {
  method: "GET" | "POST";
  path: string;
  rawQuery?: string;
  rawBody?: string;
  apiKey: string;
  privateKey: string;
}): Promise<{ ok: boolean; status: number; raw: string; data: Record<string, any> | null }> {
  const method = opts.method.toUpperCase();
  const rawQuery = opts.rawQuery ?? "";
  const rawBody = opts.rawBody ?? "";
  const timestamp = mitepayTimestamp();
  const payload = [method, opts.path, rawQuery, timestamp, rawBody].join("\n");
  const signature = await hmacHex(opts.privateKey, payload);

  const headers: Record<string, string> = {
    "X-API-Key": opts.apiKey,
    "X-Timestamp": timestamp,
    "X-Signature": signature,
    Accept: "application/json",
  };
  if (rawBody) headers["Content-Type"] = "application/json";

  const url = `${MITEPAY_BASE}${opts.path}${rawQuery ? `?${rawQuery}` : ""}`;
  const res = await fetch(url, { method, headers, body: rawBody || undefined });
  const raw = await res.text();
  let parsed: Record<string, any> | null = null;
  try {
    parsed = JSON.parse(raw || "{}");
  } catch {
    parsed = null;
  }
  if (!res.ok) console.error("[mitepay] non-ok", method, opts.path, res.status, raw.slice(0, 400));
  return { ok: res.ok, status: res.status, raw, data: parsed };
}

/** Fetch a transaction by merchant reference (our own external id). */
export async function fetchMitepayTransaction(
  apiKey: string,
  privateKey: string,
  opts: { reference?: string; merchantRef?: string },
): Promise<Record<string, any> | null> {
  const paths: string[] = [];
  if (opts.reference) paths.push(`/v1/pg/transactions/${encodeURIComponent(opts.reference)}`);
  if (opts.merchantRef) {
    paths.push(`/v1/pg/transactions/by-merchant-ref/${encodeURIComponent(opts.merchantRef)}`);
  }
  for (const path of paths) {
    const r = await mitepayRequest({ method: "GET", path, apiKey, privateKey });
    if (!r.ok || !r.data) continue;
    const d = r.data.data ?? r.data;
    if (d && typeof d === "object" && d.status) return d as Record<string, any>;
  }
  return null;
}

/** Credit a pending deposit transaction once. Safe to call repeatedly. */
export async function creditDeposit(admin: any, tx: any, paidAmount: number, source: string) {
  const meta = (tx.payment_metadata as any) || {};
  const creditAmount = Number(meta.credit_amount ?? tx.amount ?? 0);

  const { data: updated } = await admin
    .from("transactions")
    .update({
      status: "success",
      payment_metadata: {
        ...meta,
        paid_amount: paidAmount || Number(meta.total_bayar ?? tx.amount ?? 0),
        confirmed_by: source,
        confirmed_at: new Date().toISOString(),
      },
    })
    .eq("id", tx.id)
    .eq("status", "pending")
    .select("id");

  if (!updated || updated.length === 0) return { credited: false, amount: 0 };

  // total_recharge is maintained by the DB trigger (sync_profile_totals)
  const { data: profile } = await admin
    .from("profiles").select("balance").eq("user_id", tx.user_id).maybeSingle();

  if (profile) {
    await admin.from("profiles").update({
      balance: Number(profile.balance || 0) + creditAmount,
    }).eq("user_id", tx.user_id);
  }

  return { credited: true, amount: creditAmount };
}
