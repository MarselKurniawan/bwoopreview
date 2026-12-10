export { normalizeNationalPhone } from '../../supabase/functions/_shared/phone';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function generateVerificationCode(): string {
  const values = crypto.getRandomValues(new Uint32Array(4));
  return Array.from(values, value => ALPHABET[value % ALPHABET.length]).join('');
}
export function matchesVerification(input: string, code: string): boolean {
  return code.length === 4 && input.trim().toUpperCase() === code;
}
