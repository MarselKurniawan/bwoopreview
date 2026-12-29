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
