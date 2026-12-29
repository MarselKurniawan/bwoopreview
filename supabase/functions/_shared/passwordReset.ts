export const MAX_PASSWORD_RESET_OTP_ATTEMPTS = 5;

export function isValidPasswordResetCode(value: string): boolean {
  return /^\d{6}$/.test(value);
}

export function registerOtpFailure(currentAttempts: number) {
  const attempts = Math.max(0, currentAttempts) + 1;
  return {
    attempts,
    exhausted: attempts >= MAX_PASSWORD_RESET_OTP_ATTEMPTS,
  };
}

/** Uniform six-digit code with rejection sampling, using the OS cryptographic source. */
export function generatePasswordResetOtp(): string {
  const bytes = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / 900000) * 900000;
  do { crypto.getRandomValues(bytes); } while (bytes[0] >= limit);
  return String(100000 + bytes[0] % 900000);
}
