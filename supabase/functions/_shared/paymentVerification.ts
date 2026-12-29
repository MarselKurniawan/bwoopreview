/** Bind both server-stored identifiers, never an invoice amount alone. */
export function matchesMitepayTransaction(tx: any, remote: any): boolean {
  const merchant = String(tx.payment_reference ?? "").trim();
  const reference = String(tx.payment_metadata?.reference ?? "").trim();
  return tx.payment_method === "MITEPAY_QRIS" && ["recharge", "deposit"].includes(tx.type)
    && merchant.length > 0 && reference.length > 0
    && String(remote.merchant_reference ?? "").trim() === merchant
    && String(remote.reference ?? "").trim() === reference;
}
