export const normalizeCouponCode = (value: string) => value.toUpperCase().replace(/[^A-Z]/g, "");
export const generateCouponCode = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), value => "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[value % 26]).join("");
