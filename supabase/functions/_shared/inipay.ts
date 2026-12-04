export const INIPAY_BASE = "https://www.iniaku.my.id";

const PAID = ["paid", "success", "settled", "completed", "successful"];
const FAILED = ["expired", "failed", "cancelled", "canceled", "rejected"];

export const isPaidStatus = (s: string) => PAID.includes(s.toLowerCase());
export const isFailedStatus = (s: string) => FAILED.includes(s.toLowerCase());

/**
 * Ask IniPay directly about an invoice. Tries the documented invoice endpoints
 * until one answers with JSON. Returns null when nothing usable is found.
 */
export async function fetchInipayInvoice(
  apiKey: string,
  opts: { invoiceId?: string; externalId?: string },
): Promise<Record<string, any> | null> {
  const paths: string[] = [];
  if (opts.invoiceId) {
    paths.push(`/api/pay/v1/invoices/${encodeURIComponent(opts.invoiceId)}`);
  }
  if (opts.externalId) {
    paths.push(`/api/pay/v1/invoices/${encodeURIComponent(opts.externalId)}`);
    paths.push(`/api/pay/v1/invoices?external_id=${encodeURIComponent(opts.externalId)}`);
  }

  for (const path of paths) {
    try {
      const res = await fetch(`${INIPAY_BASE}${path}`, {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
      });
      const raw = await res.text();
      if (!res.ok) {
        console.log("[inipay status] non-ok", path, res.status, raw.slice(0, 200));
        continue;
      }
      let payload: any = {};
      try {
        payload = JSON.parse(raw || "{}");
      } catch {
        continue;
      }
      let d = payload.data ?? payload;
      if (Array.isArray(d)) d = d[0];
      if (d && typeof d === "object" && (d.status || d.transaction_status)) return d;
    } catch (e) {
      console.log("[inipay status] fetch error", path, (e as Error).message);
    }
  }
  return null;
}

/** Credit a pending deposit transaction once. Safe to call repeatedly. */
export async function creditDeposit(admin: any, tx: any, paidAmount: number, source: string) {
  const meta = (tx.payment_metadata as any) || {};
  const creditAmount = Number(meta.credit_amount ?? tx.amount ?? 0);

  // Only credit when the row is still pending (guards double credit).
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

  const { data: profile } = await admin
    .from("profiles").select("balance, total_recharge").eq("user_id", tx.user_id).maybeSingle();

  if (profile) {
    await admin.from("profiles").update({
      balance: Number(profile.balance || 0) + creditAmount,
      total_recharge: Number(profile.total_recharge || 0) + creditAmount,
    }).eq("user_id", tx.user_id);
  }

  return { credited: true, amount: creditAmount };
}
