import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isValidPasswordResetCode,
  MAX_PASSWORD_RESET_OTP_ATTEMPTS,
  registerOtpFailure,
} from "../../supabase/functions/_shared/passwordReset";

test("public reset codes cannot be captcha or development bypass strings", () => {
  assert.equal(isValidPasswordResetCode("CAPTCHA_BYPASS"), false);
  assert.equal(isValidPasswordResetCode("DEV_SKIP_OTP_BYPASS"), false);
  assert.equal(isValidPasswordResetCode("123456"), true);
});

test("a reset OTP locks after five wrong attempts", () => {
  let attempts = 0;
  for (let index = 0; index < MAX_PASSWORD_RESET_OTP_ATTEMPTS - 1; index++) {
    const result = registerOtpFailure(attempts);
    attempts = result.attempts;
    assert.equal(result.exhausted, false);
  }
  const last = registerOtpFailure(attempts);
  assert.equal(last.attempts, 5);
  assert.equal(last.exhausted, true);
});
