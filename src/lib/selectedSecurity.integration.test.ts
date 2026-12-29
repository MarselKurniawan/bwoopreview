import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const sessionFile = process.env.SECURITY_TEST_SESSION_FILE;
const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const enabled = Boolean(sessionFile && url && key);
const publicEndpointsEnabled = Boolean(url && key);
async function request(path: string, body: object, authenticated = false, method = "POST") {
  const session = authenticated ? JSON.parse(readFileSync(sessionFile!, "utf8")) : null;
  return fetch(`${url}${path}`, { method, headers: { apikey: key!, "Content-Type": "application/json", ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}) }, body: JSON.stringify(body) });
}
test("removed public administrator creation and password reset endpoints stay unavailable", { skip: !publicEndpointsEnabled }, async () => {
  assert.equal((await request("/functions/v1/create-admin-user", {})).status, 404);
  for (const code of ["CAPTCHA_BYPASS", "DEV_SKIP_OTP_BYPASS"]) {
    assert.equal((await request("/functions/v1/reset-password", { phone: "081234567890", code, newPassword: "111111" })).status, 404);
  }
});
test("public requests cannot grant administrator roles", { skip: !publicEndpointsEnabled }, async () => {
  const response = await request("/rest/v1/user_roles", { user_id: "00000000-0000-0000-0000-000000000001", role: "admin" });
  assert.ok([401, 403].includes(response.status));
});
test("members cannot grant themselves administrator roles", { skip: !enabled }, async () => {
  const session = JSON.parse(readFileSync(sessionFile!, "utf8"));
  const response = await request("/rest/v1/user_roles", { user_id: session.user_id, role: "admin" }, true);
  assert.ok([401, 403].includes(response.status));
});
test("draft payment endpoints never process or credit callbacks", { skip: !enabled }, async () => {
  for (const name of ["inipay-webhook", "paylabs-notify", "paylabs-check-status"]) {
    assert.equal((await request(`/functions/v1/${name}`, { status: "paid", amount: 999999 })).status, 503);
  }
});
test("members cannot increase balance or manufacture a gateway deposit", { skip: !enabled }, async () => {
  const session = JSON.parse(readFileSync(sessionFile!, "utf8"));
  const profile = await request("/rest/v1/rpc/ensure_my_profile", {}, true);
  assert.ok([200, 204].includes(profile.status));
  const response = await request(`/rest/v1/profiles?user_id=eq.${session.user_id}`, { balance: 999999 }, true, "PATCH");
  assert.equal(response.status, 403);
  const forged = await request("/rest/v1/transactions", { user_id: session.user_id, type: "recharge", amount: 999999, status: "pending", payment_method: "MITEPAY_QRIS", payment_reference: "FORGED-SECURITY-TEST" }, true);
  assert.equal(forged.status, 403);
});
test("MitePay rejects missing callback references and unsigned status checks", { skip: !enabled }, async () => {
  assert.equal((await request("/functions/v1/mitepay-webhook", {})).status, 400);
  assert.equal((await request("/functions/v1/mitepay-check-status", {})).status, 401);
});
test("members can sign published article photos but not unpublished files", { skip: !enabled || !process.env.SECURITY_PRIVATE_PHOTO || !process.env.SECURITY_PUBLIC_PHOTO }, async () => {
  const hidden = await request(`/storage/v1/object/sign/article-images/${process.env.SECURITY_PRIVATE_PHOTO}`, { expiresIn: 60 }, true);
  assert.equal(hidden.status, 400);
  const denied = await hidden.json();
  assert.equal(denied.statusCode, "404");
  assert.equal(denied.signedURL, undefined);
  const visible = await request(`/storage/v1/object/sign/article-images/${process.env.SECURITY_PUBLIC_PHOTO}`, { expiresIn: 60 }, true);
  assert.equal(visible.status, 200);
  assert.ok((await visible.json()).signedURL);
});
