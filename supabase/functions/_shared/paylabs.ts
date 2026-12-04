// Shared Paylabs payment gateway helpers (API v4.8.1 / v2)
// Signature: RSA-SHA256 over `${METHOD}:${endpoint}:${sha256hex(minifiedBody)}:${timestamp}`

export const PAYLABS_ENV = (Deno.env.get("PAYLABS_ENV") || "sandbox").trim().toLowerCase();
export const MERCHANT_ID = (Deno.env.get("PAYLABS_MERCHANT_ID") || "").trim();
const PRIVATE_KEY_PEM = (Deno.env.get("PAYLABS_PRIVATE_KEY") || "").trim();
// Kunci publik Paylabs untuk verifikasi notifikasi. PAYLABS_PUBLIC_KEY sering berisi
// public key milik merchant sendiri, jadi PAYLABS_NOTIFY_PUBLIC_KEY diprioritaskan.
const PUBLIC_KEY_PEM = (Deno.env.get("PAYLABS_NOTIFY_PUBLIC_KEY") || Deno.env.get("PAYLABS_PUBLIC_KEY") || "").trim();

export const PAYLABS_BASE = (
  Deno.env.get("PAYLABS_BASE_URL") ||
  (PAYLABS_ENV === "production" ? "https://pay.paylabs.co.id" : "https://sit-pay.paylabs.co.id")
)
  .trim()
  .replace(/\/+$/, "");

export function assertCreds() {
  if (!MERCHANT_ID || !PRIVATE_KEY_PEM) {
    throw new Error("Kredensial Paylabs belum dikonfigurasi");
  }
}

/** Jakarta-offset timestamp required by Paylabs, without fractional seconds. */
export function paylabsTimestamp(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";

  return (
    `${get("year")}-${get("month")}-${get("day")}` +
    `T${get("hour")}:${get("minute")}:${get("second")}` +
    `+07:00`
  );
}

function pemToDer(pem: string): Uint8Array {
  const b64 = pem
    .replace(/-----BEGIN [^-]+-----/g, "")
    .replace(/-----END [^-]+-----/g, "")
    .replace(/\\n/g, "")
    .replace(/\s+/g, "");
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toLowerCase();
}

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromBase64(b64: string): Uint8Array {
  const raw = atob(b64.replace(/\s+/g, ""));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export async function stringToSign(method: string, endpoint: string, body: string, timestamp: string): Promise<string> {
  const hashed = await sha256Hex(body);
  return `${method.toUpperCase()}:${endpoint}:${hashed}:${timestamp}`;
}

async function importPrivateKey(): Promise<CryptoKey> {
  return await crypto.subtle.importKey(
    "pkcs8",
    pemToDer(PRIVATE_KEY_PEM),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

async function importPublicKey(): Promise<CryptoKey> {
  return await crypto.subtle.importKey(
    "spki",
    pemToDer(PUBLIC_KEY_PEM),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
}

async function verifyMerchantSignature(signature: string, content: string): Promise<boolean | null> {
  if (!PUBLIC_KEY_PEM) return null;
  try {
    const key = await importPublicKey();
    return await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      key,
      fromBase64(signature),
      new TextEncoder().encode(content),
    );
  } catch (error) {
    console.error("[Paylabs] merchant public key validation failed", (error as Error).message);
    return false;
  }
}

export async function signPayload(method: string, endpoint: string, body: string, timestamp: string): Promise<string> {
  const key = await importPrivateKey();
  const data = new TextEncoder().encode(await stringToSign(method, endpoint, body, timestamp));
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, data);
  return toBase64(sig);
}

export async function verifyNotification(
  method: string,
  endpoint: string,
  body: string,
  timestamp: string,
  signature: string,
): Promise<boolean> {
  if (!PUBLIC_KEY_PEM || !signature || !timestamp) return false;
  try {
    const key = await importPublicKey();
    const data = new TextEncoder().encode(await stringToSign(method, endpoint, body, timestamp));
    return await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, fromBase64(signature), data);
  } catch (e) {
    console.error("[Paylabs] verify error", (e as Error).message);
    return false;
  }
}

export interface PaylabsResponse {
  ok: boolean;
  status: number;
  json: Record<string, any>;
}

/** POST to a Paylabs endpoint (endpoint must start with /payment/...) */
// export async function paylabsPost(
//   endpoint: string,
//   payload: Record<string, unknown>,
// ): Promise<PaylabsResponse> {
//   assertCreds();
//   const timestamp = paylabsTimestamp();
//   const body = JSON.stringify(payload);
//   const signature = await signPayload("POST", endpoint, body, timestamp);

//   const res = await fetch(`${PAYLABS_BASE}${endpoint}`, {
//     method: "POST",
//     headers: {
//       "Content-Type": "application/json;charset=utf-8",
//       "X-TIMESTAMP": timestamp,
//       "X-SIGNATURE": signature,
//       "X-PARTNER-ID": MERCHANT_ID,
//       "X-REQUEST-ID": String(payload.requestId || crypto.randomUUID()),
//     },
//     body,
//   });

//   const text = await res.text();
//   let json: Record<string, any>;
//   try {
//     json = JSON.parse(text);
//   } catch {
//     json = { errCode: "-1", errCodeDes: text };
//   }
//   return { ok: res.ok, status: res.status, json };
// }

export async function paylabsPost(endpoint: string, payload: Record<string, unknown>): Promise<PaylabsResponse> {
  assertCreds();

  const timestamp = paylabsTimestamp();

  // Pastikan requestId selalu ada
  const requestId = String(payload.requestId || crypto.randomUUID());

  // Pastikan body yang ditandatangani = body yang dikirim
  const bodyPayload = {
    ...payload,
    requestId,
  };

  const body = JSON.stringify(bodyPayload);
  const canonical = await stringToSign("POST", endpoint, body, timestamp);
  const signature = await signPayload("POST", endpoint, body, timestamp);
  const localKeyPairMatches = await verifyMerchantSignature(signature, canonical);

  if (localKeyPairMatches === false) {
    throw new Error(
      "PAYLABS_PRIVATE_KEY dan PAYLABS_PUBLIC_KEY bukan pasangan kunci yang sama. Perbarui kredensial Paylabs sebelum mencoba lagi.",
    );
  }

  const url = `${PAYLABS_BASE}${endpoint}`;

  console.log("[Paylabs REQUEST]", {
    environment: PAYLABS_ENV,
    baseUrl: PAYLABS_BASE,
    endpoint,
    url,
    merchantId: MERCHANT_ID,
    requestId,
    timestamp,
    body,
    bodyHashNote: "SHA256(body) used for signature",
    localKeyPairMatches,
  });

  const res = await fetch(url, {
    method: "POST",

    headers: {
      "Content-Type": "application/json;charset=utf-8",

      "X-TIMESTAMP": timestamp,

      "X-SIGNATURE": signature,

      "X-PARTNER-ID": MERCHANT_ID,

      // HARUS sama dengan body.requestId
      "X-REQUEST-ID": requestId,
    },

    body,
  });

  const text = await res.text();

  let json: Record<string, any>;

  try {
    json = JSON.parse(text);
  } catch {
    json = {
      errCode: "-1",
      errCodeDes: text,
    };
  }

  console.log("[Paylabs RESPONSE]", {
    status: res.status,
    ok: res.ok,
    requestId,
    response: json,
  });

  return {
    ok: res.ok,
    status: res.status,
    json,
  };
}

export function isSuccess(json: Record<string, any>): boolean {
  return String(json?.errCode ?? "") === "0";
}

export function paylabsError(json: Record<string, any>): string {
  return String(json?.errCodeDes || json?.errCodeDesc || json?.message || "Paylabs error");
}

export function formatAmount(amount: number): string {
  return amount.toFixed(2);
}

export type ChannelGroup = "QRIS" | "VA" | "EWALLET";

export interface PaylabsChannel {
  group: ChannelGroup;
  /** paymentType sent to Paylabs */
  code: string;
  name: string;
  min_trx: number;
  max_trx: number;
  fee_amount: number;
  fee_percent: number;
  type_fee: string;
  needs_phone?: boolean;
}

/** Paylabs has no list-channel endpoint; this mirrors the product list in the docs. */
export const PAYLABS_CHANNELS: PaylabsChannel[] = [
  {
    group: "QRIS",
    code: "QRIS",
    name: "QRIS (semua e-wallet & bank)",
    min_trx: 10000,
    max_trx: 10000000,
    fee_amount: 0,
    fee_percent: 0,
    type_fee: "merchant",
  },

  {
    group: "VA",
    code: "BCAVA",
    name: "Virtual Account BCA",
    min_trx: 10000,
    max_trx: 100000000,
    fee_amount: 0,
    fee_percent: 0,
    type_fee: "merchant",
  },
  {
    group: "VA",
    code: "BRIVA",
    name: "Virtual Account BRI",
    min_trx: 10000,
    max_trx: 100000000,
    fee_amount: 0,
    fee_percent: 0,
    type_fee: "merchant",
  },
  {
    group: "VA",
    code: "MandiriVA",
    name: "Virtual Account Mandiri",
    min_trx: 10000,
    max_trx: 100000000,
    fee_amount: 0,
    fee_percent: 0,
    type_fee: "merchant",
  },
  {
    group: "VA",
    code: "BNIVA",
    name: "Virtual Account BNI",
    min_trx: 10000,
    max_trx: 100000000,
    fee_amount: 0,
    fee_percent: 0,
    type_fee: "merchant",
  },
  {
    group: "VA",
    code: "PermataVA",
    name: "Virtual Account Permata",
    min_trx: 10000,
    max_trx: 100000000,
    fee_amount: 0,
    fee_percent: 0,
    type_fee: "merchant",
  },
  {
    group: "VA",
    code: "CIMBVA",
    name: "Virtual Account CIMB",
    min_trx: 15000,
    max_trx: 100000000,
    fee_amount: 0,
    fee_percent: 0,
    type_fee: "merchant",
  },
  {
    group: "VA",
    code: "BSIVA",
    name: "Virtual Account BSI",
    min_trx: 10000,
    max_trx: 100000000,
    fee_amount: 0,
    fee_percent: 0,
    type_fee: "merchant",
  },

  {
    group: "EWALLET",
    code: "DANABALANCE",
    name: "DANA",
    min_trx: 10000,
    max_trx: 10000000,
    fee_amount: 0,
    fee_percent: 0,
    type_fee: "merchant",
  },
  {
    group: "EWALLET",
    code: "OVOBALANCE",
    name: "OVO",
    min_trx: 10000,
    max_trx: 10000000,
    fee_amount: 0,
    fee_percent: 0,
    type_fee: "merchant",
    needs_phone: true,
  },
  {
    group: "EWALLET",
    code: "SHOPEEBALANCE",
    name: "ShopeePay",
    min_trx: 10000,
    max_trx: 10000000,
    fee_amount: 0,
    fee_percent: 0,
    type_fee: "merchant",
  },
  {
    group: "EWALLET",
    code: "LINKAJABALANCE",
    name: "LinkAja",
    min_trx: 10000,
    max_trx: 10000000,
    fee_amount: 0,
    fee_percent: 0,
    type_fee: "merchant",
  },
  {
    group: "EWALLET",
    code: "GOPAYBALANCE",
    name: "GoPay",
    min_trx: 10000,
    max_trx: 10000000,
    fee_amount: 0,
    fee_percent: 0,
    type_fee: "merchant",
  },
];

export function findChannel(code: string): PaylabsChannel | undefined {
  return PAYLABS_CHANNELS.find((c) => c.code.toLowerCase() === String(code || "").toLowerCase());
}

export function createEndpoint(group: ChannelGroup): string {
  if (group === "QRIS") return "/payment/v2.3/qris/create";
  if (group === "VA") return "/payment/v2.3/va/create";
  return "/payment/v2.3/ewallet/create";
}

export function queryEndpoint(group: ChannelGroup): string {
  if (group === "QRIS") return "/payment/v2.3/qris/query";
  if (group === "VA") return "/payment/v2.3/va/query";
  return "/payment/v2.3/ewallet/query";
}

/** Paylabs-hosted checkout page (all methods in one link). */
export const H5_CREATE_ENDPOINT = "/payment/v2.3/h5/createLink";

export const corsHeadersLocal = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
