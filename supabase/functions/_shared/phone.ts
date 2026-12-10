export function normalizeNationalPhone(value: string): string {
  return value.replace(/\D/g, '').replace(/^(?:62|0)+/, '');
}
export function phoneVariants(value: string): string[] {
  const national = normalizeNationalPhone(value);
  return [...new Set([value, value.replace(/\D/g, ''), national, `0${national}`, `62${national}`, `+62${national}`])];
}
