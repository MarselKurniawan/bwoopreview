import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeServicePhone, serviceContactLink, serviceContactSchema } from "./serviceContacts";

test("local WhatsApp numbers use the Indonesian country code", () => {
  assert.equal(normalizeServicePhone("0812 3456 7890"), "6281234567890");
  assert.equal(serviceContactLink("0812-3456-7890"), "https://wa.me/6281234567890");
});
test("international numbers keep their own country code", () => {
  assert.equal(normalizeServicePhone("+44 7529 467172"), "447529467172");
  assert.equal(normalizeServicePhone("+62 (812) 3456-7890"), "6281234567890");
});
test("contact names and phone numbers must be valid before saving", () => {
  for (const phone of ["", "123", "0812abc345678", "https://wa.me/6281234567890", "1".repeat(16)]) {
    assert.equal(serviceContactSchema.safeParse({ label: "CS", phone }).success, false);
  }
  assert.equal(serviceContactSchema.safeParse({ label: " ", phone: "081234567890" }).success, false);
  assert.deepEqual(serviceContactSchema.parse({ label: " CS 2 ", phone: "081234567890" }), { label: "CS 2", phone: "6281234567890" });
});