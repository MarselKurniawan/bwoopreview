import { z } from "zod";

export const normalizeServicePhone = (value: string) => {
  const digits = value.replace(/[\s()+.-]/g, "");
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
};

export const serviceContactSchema = z.object({
  label: z.string().trim().min(1, "Isi nama layanan.").max(60, "Nama layanan maksimal 60 karakter."),
  phone: z.string().transform(normalizeServicePhone).pipe(
    z.string().regex(/^[1-9][0-9]{7,14}$/, "Isi nomor WhatsApp yang valid, dengan awalan 08 atau kode negara."),
  ),
});

export type ServiceContact = { id: string; label: string; phone: string };
export const serviceContactLink = (phone: string) => `https://wa.me/${normalizeServicePhone(phone)}`;